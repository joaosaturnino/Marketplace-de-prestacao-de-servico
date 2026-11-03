import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createSessionToken, revokeOtherSessions, revokeSession } from '../services/sessions.js';
import { validatePasswordStrength } from '../services/validation.js';
import { buildTotpUri, decryptTotpSecret, encryptTotpSecret, generateTotpSecret, verifyTotp } from '../services/totp.js';

const router = Router();

router.use(authenticate);

router.get('/me', async (req, res, next) => {
  try {
    const [user] = await query(
      `SELECT id, name, email, role, status, failed_login_attempts, locked_until, last_login_at, password_changed_at, two_factor_enabled
      FROM users
      WHERE id = ?
      LIMIT 1`,
      [req.user.id]
    );

    const events = await query(
      `SELECT id, event_type, severity, ip_address, user_agent, created_at
      FROM security_events
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 12`,
      [req.user.id]
    );

    return res.json({
      user,
      events,
      recommendations: buildRecommendations(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/two-factor/setup', async (req, res, next) => {
  try {
    const [user] = await query('SELECT email, two_factor_enabled FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!user) return res.status(404).json({ message: 'Usuário não encontrado.' });
    if (user.two_factor_enabled) return res.status(409).json({ message: 'A autenticação em duas etapas já está ativa.' });
    const secret = generateTotpSecret();
    await query('UPDATE users SET two_factor_secret = ? WHERE id = ?', [encryptTotpSecret(secret), req.user.id]);
    await auditEvent(req, 'SECURITY_TWO_FACTOR_SETUP_STARTED');
    return res.json({ secret, uri: buildTotpUri(secret, user.email), message: 'Chave gerada. Confirme um código para concluir a ativação.' });
  } catch (error) {
    return next(error);
  }
});

router.post('/two-factor/enable', async (req, res, next) => {
  try {
    const [user] = await query('SELECT two_factor_secret, two_factor_enabled FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!user?.two_factor_secret) return res.status(409).json({ message: 'Inicie a configuração do autenticador primeiro.' });
    if (user.two_factor_enabled) return res.json({ message: 'A autenticação em duas etapas já está ativa.' });
    let valid = false;
    try { valid = verifyTotp(decryptTotpSecret(user.two_factor_secret), req.body.code); } catch { valid = false; }
    if (!valid) {
      await auditEvent(req, 'SECURITY_TWO_FACTOR_ENABLE_FAILED', { severity: 'WARN' });
      return res.status(400).json({ message: 'Código inválido. Confira o horário do aparelho e tente novamente.' });
    }
    await query('UPDATE users SET two_factor_enabled = TRUE WHERE id = ?', [req.user.id]);
    await revokeOtherSessions(req.user.id, req.user.sessionId);
    await auditEvent(req, 'SECURITY_TWO_FACTOR_ENABLED');
    return res.json({ message: 'Autenticação em duas etapas ativada.' });
  } catch (error) {
    return next(error);
  }
});

router.delete('/two-factor', async (req, res, next) => {
  try {
    const [user] = await query('SELECT password_hash, two_factor_secret, two_factor_enabled FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!user?.two_factor_enabled) return res.json({ message: 'A autenticação em duas etapas já está desativada.' });
    if (!req.body.password || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(400).json({ message: 'Senha atual inválida.' });
    }
    let valid = false;
    try { valid = verifyTotp(decryptTotpSecret(user.two_factor_secret), req.body.code); } catch { valid = false; }
    if (!valid) return res.status(400).json({ message: 'Código de autenticação inválido.' });
    await query('UPDATE users SET two_factor_enabled = FALSE, two_factor_secret = NULL WHERE id = ?', [req.user.id]);
    await auditEvent(req, 'SECURITY_TWO_FACTOR_DISABLED', { severity: 'WARN' });
    return res.json({ message: 'Autenticação em duas etapas desativada.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/password', async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Informe a senha atual e a nova senha.' });
  }

  const passwordStrength = validatePasswordStrength(newPassword);
  if (!passwordStrength.valid) {
    return res.status(400).json({ message: passwordStrength.message });
  }

  if (String(currentPassword) === String(newPassword)) {
    return res.status(400).json({ message: 'A nova senha deve ser diferente da senha atual.' });
  }

  try {
    const users = await query(
      'SELECT id, name, email, role, password_hash FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    const user = users[0];

    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      await auditEvent(req, 'SECURITY_PASSWORD_CHANGE_FAILED', { severity: 'WARN' });
      return res.status(400).json({ message: 'Senha atual inválida.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await query(
      `UPDATE users
      SET password_hash = ?, password_changed_at = NOW(), failed_login_attempts = 0, locked_until = NULL
      WHERE id = ?`,
      [passwordHash, req.user.id]
    );

    await auditEvent(req, 'SECURITY_PASSWORD_CHANGED', { severity: 'INFO' });
    await revokeOtherSessions(req.user.id, null);

    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    const session = await createSessionToken(req, publicUser);
    return res.json({
      token: session.token,
      user: publicUser,
      message: 'Senha alterada com sucesso. Suas sessões antigas foram invalidadas.'
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/sessions', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, ip_address, user_agent, revoked_at, last_seen_at, expires_at, created_at
      FROM user_sessions
      WHERE user_id = ?
      ORDER BY last_seen_at DESC, created_at DESC
      LIMIT 50`,
      [req.user.id]
    );
    return res.json(rows.map((row) => ({ ...row, current: row.id === req.user.sessionId })));
  } catch (error) {
    return next(error);
  }
});

router.patch('/sessions/:id/revoke', async (req, res, next) => {
  try {
    const revoked = await revokeSession(req.user.id, req.params.id);
    if (!revoked) return res.status(404).json({ message: 'Sessão não encontrada.' });
    await auditEvent(req, 'SECURITY_SESSION_REVOKED', { metadata: { sessionId: req.params.id } });
    return res.json({ message: 'Sessão encerrada.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/sessions/revoke-others', async (req, res, next) => {
  try {
    await revokeOtherSessions(req.user.id, req.user.sessionId);
    await auditEvent(req, 'SECURITY_OTHER_SESSIONS_REVOKED');
    return res.json({ message: 'Outras sessões encerradas.' });
  } catch (error) {
    return next(error);
  }
});

router.get('/admin/summary', authorize('ADMIN'), async (_req, res, next) => {
  try {
    const [stats] = await query(
      `SELECT
        SUM(status = 'BLOQUEADO') AS blocked_users,
        SUM(locked_until IS NOT NULL AND locked_until > NOW()) AS locked_users,
        SUM(failed_login_attempts >= 3) AS users_with_failed_attempts,
        SUM(password_changed_at < DATE_SUB(NOW(), INTERVAL 180 DAY)) AS stale_passwords,
        SUM(two_factor_enabled = TRUE) AS two_factor_users,
        COUNT(*) AS total_users
      FROM users`
    );

    const eventsByType = await query(
      `SELECT event_type, severity, COUNT(*) AS total, MAX(created_at) AS last_seen_at
      FROM security_events
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY event_type, severity
      ORDER BY total DESC, last_seen_at DESC
      LIMIT 20`
    );

    const recentEvents = await query(
      `SELECT
        se.id,
        se.user_id,
        se.event_type,
        se.severity,
        se.ip_address,
        se.user_agent,
        se.created_at,
        u.name AS user_name,
        u.email AS user_email,
        u.role AS user_role
      FROM security_events se
      LEFT JOIN users u ON u.id = se.user_id
      ORDER BY se.created_at DESC
      LIMIT 50`
    );

    return res.json({ stats, eventsByType, recentEvents });
  } catch (error) {
    return next(error);
  }
});

function buildRecommendations(user) {
  const recommendations = [];
  const passwordChangedAt = user?.password_changed_at ? new Date(user.password_changed_at).getTime() : 0;
  const daysSincePasswordChange = passwordChangedAt
    ? Math.floor((Date.now() - passwordChangedAt) / 86_400_000)
    : null;

  if (daysSincePasswordChange === null || daysSincePasswordChange > 180) {
    recommendations.push('Troque sua senha para manter a conta atualizada.');
  }

  if (Number(user?.failed_login_attempts || 0) > 0) {
    recommendations.push('Houve tentativa recente de login incorreto. Revise os acessos abaixo.');
  }

  if (!user?.two_factor_enabled) {
    recommendations.push('Ative a autenticação em duas etapas para proteger novos logins.');
  }

  if (!recommendations.length) {
    recommendations.push('Sua conta não possui alertas de segurança no momento.');
  }

  return recommendations;
}

export default router;
