import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createSessionToken, revokeOtherSessions, revokeSession } from '../services/sessions.js';
import { validatePasswordStrength } from '../services/validation.js';

const router = Router();

router.use(authenticate);

router.get('/me', async (req, res, next) => {
  try {
    const [user] = await query(
      `SELECT id, name, email, role, status, failed_login_attempts, locked_until, last_login_at, password_changed_at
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
      return res.status(401).json({ message: 'Senha atual inválida.' });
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
        SUM(password_changed_at < DATE_SUB(NOW(), INTERVAL 180 DAY)) AS stale_passwords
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

  if (!recommendations.length) {
    recommendations.push('Sua conta não possui alertas de segurança no momento.');
  }

  return recommendations;
}

export default router;
