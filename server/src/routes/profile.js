import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { normalizeEmail, normalizeText, validateEmail } from '../services/validation.js';

const router = Router();

async function getProfile(user) {
  const users = await query(
    `SELECT id, name, email, role, status, last_login_at, password_changed_at, created_at
    FROM users
    WHERE id = ?
    LIMIT 1`,
    [user.id]
  );
  const base = users[0];

  if (!base) return null;

  if (base.role === 'CLIENTE') {
    const profiles = await query(
      'SELECT phone, city, state, address FROM client_profiles WHERE user_id = ? LIMIT 1',
      [base.id]
    );
    return { ...base, profile: profiles[0] || {} };
  }

  if (base.role === 'PRESTADOR') {
    const profiles = await query(
      'SELECT phone, document, city, state, bio, rating, service_fee_rate, is_verified FROM provider_profiles WHERE user_id = ? LIMIT 1',
      [base.id]
    );
    return { ...base, profile: profiles[0] || {} };
  }

  return { ...base, profile: {} };
}

router.get('/', authenticate, async (req, res, next) => {
  try {
    const profile = await getProfile(req.user);

    if (!profile) {
      return res.status(404).json({ message: 'Perfil não encontrado.' });
    }

    return res.json(profile);
  } catch (error) {
    return next(error);
  }
});

router.get('/export', authenticate, async (req, res, next) => {
  try {
    const profile = await getProfile(req.user);
    if (!profile) return res.status(404).json({ message: 'Perfil não encontrado.' });

    const requestFilter = req.user.role === 'CLIENTE' ? 'client_id' : 'provider_id';
    const [requests, notifications, tickets, sessions, securityEvents, financial] = await Promise.all([
      req.user.role === 'ADMIN'
        ? Promise.resolve([])
        : query(`SELECT * FROM service_requests WHERE ${requestFilter} = ? ORDER BY created_at DESC`, [req.user.id]),
      query('SELECT title, message, type, action_view, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]),
      query('SELECT id, subject, category, priority, status, created_at, updated_at FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]),
      query('SELECT ip_address, user_agent, revoked_at, last_seen_at, expires_at, created_at FROM user_sessions WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]),
      query('SELECT event_type, severity, ip_address, user_agent, created_at FROM security_events WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]),
      req.user.role === 'PRESTADOR'
        ? query('SELECT type, amount, description, created_at FROM financial_transactions WHERE provider_id = ? ORDER BY created_at DESC', [req.user.id])
        : req.user.role === 'CLIENTE'
          ? query(
            `SELECT p.amount, p.method, p.status, p.paid_at, p.created_at
            FROM payments p
            JOIN service_requests sr ON sr.id = p.request_id
            WHERE sr.client_id = ?
            ORDER BY p.created_at DESC`,
            [req.user.id]
          )
          : Promise.resolve([])
    ]);

    return res.json({
      exportedAt: new Date().toISOString(),
      account: profile,
      requests,
      notifications,
      supportTickets: tickets,
      sessions,
      securityEvents,
      financial
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/', authenticate, async (req, res, next) => {
  const { name, email, phone, city, state, address, document, bio } = req.body;
  const normalizedName = normalizeText(name, 120);
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedName || !normalizedEmail) {
    return res.status(400).json({ message: 'Nome e email são obrigatórios.' });
  }
  if (!validateEmail(normalizedEmail)) {
    return res.status(400).json({ message: 'Informe um email válido.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.execute(
      'UPDATE users SET name = ?, email = ? WHERE id = ?',
      [normalizedName, normalizedEmail, req.user.id]
    );

    if (req.user.role === 'CLIENTE') {
      await connection.execute(
        `INSERT INTO client_profiles (user_id, phone, city, state, address)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE phone = VALUES(phone), city = VALUES(city), state = VALUES(state), address = VALUES(address)`,
        [req.user.id, phone || null, city || null, state || null, address || null]
      );
    }

    if (req.user.role === 'PRESTADOR') {
      await connection.execute(
        `INSERT INTO provider_profiles (user_id, phone, document, city, state, bio)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          phone = VALUES(phone),
          document = VALUES(document),
          city = VALUES(city),
          state = VALUES(state),
          bio = VALUES(bio)`,
        [req.user.id, phone || null, document || null, city || null, state || null, bio || null]
      );
    }

    await connection.commit();
    await auditEvent(req, 'PROFILE_UPDATED', {
      metadata: {
        emailChanged: normalizedEmail !== req.user.email
      }
    });

    const user = { id: req.user.id, name: normalizedName, email: normalizedEmail, role: req.user.role };
    const profile = await getProfile(user);
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null;
    return res.json({ token, user, profile, message: 'Perfil atualizado com sucesso.' });
  } catch (error) {
    await connection.rollback();

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Já existe um usuário com este email.' });
    }

    return next(error);
  } finally {
    connection.release();
  }
});

router.delete('/', authenticate, async (req, res, next) => {
  if (req.user.role === 'ADMIN') {
    return res.status(403).json({ message: 'Contas administrativas devem ser transferidas ou bloqueadas por outro administrador.' });
  }

  const password = String(req.body.password || '');
  if (!password) return res.status(400).json({ message: 'Confirme sua senha para excluir a conta.' });

  const connection = await pool.getConnection();
  try {
    const [users] = await connection.execute('SELECT password_hash FROM users WHERE id = ? AND status = \'ATIVO\' LIMIT 1', [req.user.id]);
    if (!users[0] || !(await bcrypt.compare(password, users[0].password_hash))) {
      await auditEvent(req, 'PROFILE_DELETION_FAILED', { severity: 'WARN' });
      return res.status(401).json({ message: 'Senha incorreta.' });
    }

    await auditEvent(req, 'PROFILE_DELETION_REQUESTED', { severity: 'WARN' });
    await connection.beginTransaction();

    await connection.execute('DELETE FROM user_device_tokens WHERE user_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM notification_preferences WHERE user_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM notifications WHERE user_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM client_addresses WHERE client_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM client_favorite_providers WHERE client_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM provider_portfolio WHERE provider_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM provider_availability WHERE provider_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM provider_availability_blocks WHERE provider_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM provider_payout_accounts WHERE provider_id = ?', [req.user.id]);
    await connection.execute('DELETE FROM provider_verification_requests WHERE provider_id = ?', [req.user.id]);
    await connection.execute('UPDATE client_profiles SET phone = NULL, city = NULL, state = NULL, address = NULL WHERE user_id = ?', [req.user.id]);
    await connection.execute('UPDATE provider_profiles SET phone = NULL, document = NULL, city = NULL, state = NULL, bio = NULL WHERE user_id = ?', [req.user.id]);
    await connection.execute('UPDATE user_sessions SET ip_address = NULL, user_agent = NULL, revoked_at = COALESCE(revoked_at, NOW()) WHERE user_id = ?', [req.user.id]);
    await connection.execute('UPDATE security_events SET ip_address = NULL, user_agent = NULL, metadata = NULL WHERE user_id = ?', [req.user.id]);

    const deletedEmail = `deleted-${req.user.id}-${Date.now()}@invalid.local`;
    const unusablePassword = await bcrypt.hash(crypto.randomBytes(48).toString('hex'), 12);
    await connection.execute(
      `UPDATE users
      SET name = 'Usuário removido', email = ?, password_hash = ?, status = 'BLOQUEADO',
        failed_login_attempts = 0, locked_until = NULL, two_factor_secret = NULL,
        two_factor_enabled = FALSE, deleted_at = NOW()
      WHERE id = ?`,
      [deletedEmail, unusablePassword, req.user.id]
    );

    await connection.commit();
    return res.status(204).end();
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

export default router;
