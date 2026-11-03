import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { config } from '../config.js';
import { pool, query } from '../db.js';
import { auditEvent } from '../services/audit.js';
import { authenticate } from '../middleware/auth.js';
import { clearSessionCookie, createSessionToken, revokeOtherSessions, revokeSession } from '../services/sessions.js';
import { normalizeEmail, normalizeText, validateEmail, validatePasswordStrength } from '../services/validation.js';
import { decryptTotpSecret, verifyTotp } from '../services/totp.js';
import { sendConfiguredEmail } from '../services/outbound.js';

const router = Router();
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

router.post('/register', async (req, res, next) => {
  const { name, email, password, role, phone, city, state, address, document, bio } = req.body;
  const allowedRoles = ['CLIENTE', 'PRESTADOR'];
  const normalizedName = normalizeText(name, 120);
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedName || !normalizedEmail || !password || !allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Informe nome, email, senha e tipo de cadastro válido.' });
  }
  if (!validateEmail(normalizedEmail)) {
    return res.status(400).json({ message: 'Informe um email válido.' });
  }
  const passwordStrength = validatePasswordStrength(password);
  if (!passwordStrength.valid) {
    return res.status(400).json({ message: passwordStrength.message });
  }

  const connection = await pool.getConnection();

  try {
    const [settings] = await connection.execute(
      "SELECT setting_value FROM platform_settings WHERE setting_key = 'allow_new_registrations' LIMIT 1"
    );
    if (settings[0]?.setting_value === 'false') {
      return res.status(403).json({ message: 'Novos cadastros estão temporariamente suspensos pela administração.' });
    }

    await connection.beginTransaction();

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await connection.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [normalizedName, normalizedEmail, passwordHash, role]
    );

    const userId = result.insertId;

    if (role === 'CLIENTE') {
      await connection.execute(
        'INSERT INTO client_profiles (user_id, phone, city, state, address) VALUES (?, ?, ?, ?, ?)',
        [userId, phone || null, city || null, state || null, address || null]
      );
    }

    if (role === 'PRESTADOR') {
      await connection.execute(
        'INSERT INTO provider_profiles (user_id, phone, document, city, state, bio) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, phone || null, document || null, city || null, state || null, bio || null]
      );
    }

    await connection.commit();

    const user = { id: userId, name: normalizedName, email: normalizedEmail, role };
    await auditEvent(req, 'AUTH_REGISTER', { userId, metadata: { role } });
    const session = await createSessionToken(req, user);
    return res.status(201).json({ token: session.token, user });
  } catch (error) {
    await connection.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      await auditEvent(req, 'AUTH_REGISTER_DUPLICATE_EMAIL', { severity: 'WARN', metadata: { email: normalizedEmail } });
      return res.status(409).json({ message: 'Já existe um usuário com este email.' });
    }

    return next(error);
  } finally {
    connection.release();
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, twoFactorCode } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'Informe email e senha.' });
    }
    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ message: 'Informe um email válido.' });
    }

    const users = await query(
      `SELECT id, name, email, password_hash, role, status, failed_login_attempts, locked_until, two_factor_secret, two_factor_enabled
      FROM users
      WHERE email = ?
      LIMIT 1`,
      [normalizedEmail]
    );
    const user = users[0];

    if (user?.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      await auditEvent(req, 'AUTH_LOGIN_LOCKED', { userId: user.id, severity: 'WARN' });
      return res.status(423).json({ message: 'Conta temporariamente bloqueada. Tente novamente mais tarde.' });
    }

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      if (user) {
        const nextAttempts = Number(user.failed_login_attempts || 0) + 1;
        const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
        await query(
          `UPDATE users
          SET failed_login_attempts = ?,
            locked_until = CASE WHEN ? THEN DATE_ADD(NOW(), INTERVAL ? MINUTE) ELSE locked_until END
          WHERE id = ?`,
          [nextAttempts, shouldLock, LOCK_MINUTES, user.id]
        );
        await auditEvent(req, shouldLock ? 'AUTH_LOGIN_LOCKED_BY_FAILURES' : 'AUTH_LOGIN_FAILED', {
          userId: user.id,
          severity: shouldLock ? 'ALERT' : 'WARN',
          metadata: { attempts: nextAttempts }
        });
      } else {
        await auditEvent(req, 'AUTH_LOGIN_UNKNOWN_EMAIL', { severity: 'WARN', metadata: { email: normalizedEmail } });
      }
      return res.status(401).json({ message: 'Credenciais inválidas.' });
    }

    if (user.status !== 'ATIVO') {
      await auditEvent(req, 'AUTH_LOGIN_BLOCKED_USER', { userId: user.id, severity: 'WARN' });
      return res.status(403).json({ message: 'Usuário bloqueado.' });
    }

    if (user.two_factor_enabled) {
      if (!twoFactorCode) {
        await auditEvent(req, 'AUTH_TWO_FACTOR_REQUIRED', { userId: user.id });
        return res.status(428).json({ message: 'Informe o código do aplicativo autenticador.', requiresTwoFactor: true });
      }
      let validCode = false;
      try {
        validCode = verifyTotp(decryptTotpSecret(user.two_factor_secret), twoFactorCode);
      } catch {
        validCode = false;
      }
      if (!validCode) {
        await auditEvent(req, 'AUTH_TWO_FACTOR_FAILED', { userId: user.id, severity: 'WARN' });
        return res.status(401).json({ message: 'Código de autenticação inválido.', requiresTwoFactor: true });
      }
    }

    await query(
      'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = ?',
      [user.id]
    );
    await auditEvent(req, 'AUTH_LOGIN_SUCCESS', { userId: user.id });

    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    const session = await createSessionToken(req, publicUser);
    return res.json({ token: session.token, user: publicUser });
  } catch (error) {
    return next(error);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ message: 'Informe um email válido.' });
    }

    const users = await query(
      'SELECT id, email, status FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );
    const user = users[0];

    if (!user || user.status !== 'ATIVO') {
      await auditEvent(req, 'AUTH_PASSWORD_RESET_REQUEST_UNKNOWN', { severity: 'WARN', metadata: { email: normalizedEmail } });
      return res.json({ message: 'Se o email estiver cadastrado, enviaremos instruções para redefinir a senha.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [user.id, tokenHash]
    );
    await auditEvent(req, 'AUTH_PASSWORD_RESET_REQUESTED', { userId: user.id });

    const response = { message: 'Se o email estiver cadastrado, enviaremos instruções para redefinir a senha.' };
    let emailSent = false;
    try {
      const resetUrl = new URL(config.integrations.publicWebUrl);
      resetUrl.searchParams.set('reset', token);
      emailSent = await sendConfiguredEmail({
        to: user.email,
        subject: 'Redefina sua senha do Pra Já',
        text: `Recebemos um pedido para redefinir sua senha. Acesse este link em até 30 minutos: ${resetUrl.toString()}\n\nSe você não fez este pedido, ignore esta mensagem.`
      });
    } catch (error) {
      console.error('Falha ao enviar email de recuperação de senha:', error.message);
    }

    if (!config.isProduction && !emailSent) {
      response.resetToken = token;
    }

    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

router.post('/reset-password', async (req, res, next) => {
  const { token, password } = req.body;
  const passwordStrength = validatePasswordStrength(password);

  if (!token || !passwordStrength.valid) {
    return res.status(400).json({ message: passwordStrength.message || 'Token e nova senha são obrigatórios.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const [tokens] = await connection.execute(
      `SELECT prt.id, prt.user_id, u.name, u.email, u.role
      FROM password_reset_tokens prt
      JOIN users u ON u.id = prt.user_id
      WHERE prt.token_hash = ? AND prt.used_at IS NULL AND prt.expires_at > NOW() AND u.status = 'ATIVO'
      LIMIT 1
      FOR UPDATE`,
      [tokenHash]
    );
    const reset = tokens[0];

    if (!reset) {
      await connection.rollback();
      await auditEvent(req, 'AUTH_PASSWORD_RESET_INVALID_TOKEN', { severity: 'WARN' });
      return res.status(400).json({ message: 'Token inválido ou expirado.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute(
      `UPDATE users
      SET password_hash = ?, password_changed_at = NOW(), failed_login_attempts = 0, locked_until = NULL
      WHERE id = ?`,
      [passwordHash, reset.user_id]
    );
    await connection.execute(
      'UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?',
      [reset.id]
    );

    await connection.commit();
    await auditEvent(req, 'AUTH_PASSWORD_RESET_COMPLETED', { userId: reset.user_id });
    await revokeOtherSessions(reset.user_id, null);

    const user = { id: reset.user_id, name: reset.name, email: reset.email, role: reset.role };
    const session = await createSessionToken(req, user);
    return res.json({ token: session.token, user, message: 'Senha redefinida com sucesso.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    if (req.user.sessionId) await revokeSession(req.user.id, req.user.sessionId);
    clearSessionCookie(res);
    await auditEvent(req, 'AUTH_LOGOUT', { userId: req.user.id });
    return res.status(204).end();
  } catch (error) {
    clearSessionCookie(res);
    return next(error);
  }
});

export default router;
