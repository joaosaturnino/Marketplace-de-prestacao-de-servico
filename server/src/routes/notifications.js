import { Router } from 'express';
import { query } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, title, message, type, action_view, read_at, created_at
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 80`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.get('/preferences', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT email_enabled, push_enabled, service_updates, billing_updates, marketing_enabled
      FROM notification_preferences
      WHERE user_id = ?
      LIMIT 1`,
      [req.user.id]
    );
    return res.json(rows[0] || {
      email_enabled: true,
      push_enabled: true,
      service_updates: true,
      billing_updates: true,
      marketing_enabled: false
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/preferences', async (req, res, next) => {
  try {
    const fields = ['email_enabled', 'push_enabled', 'service_updates', 'billing_updates', 'marketing_enabled'];
    const values = Object.fromEntries(fields.map((field) => [field, req.body[field] === true]));
    await query(
      `INSERT INTO notification_preferences
        (user_id, email_enabled, push_enabled, service_updates, billing_updates, marketing_enabled)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        email_enabled = VALUES(email_enabled),
        push_enabled = VALUES(push_enabled),
        service_updates = VALUES(service_updates),
        billing_updates = VALUES(billing_updates),
        marketing_enabled = VALUES(marketing_enabled)`,
      [req.user.id, values.email_enabled, values.push_enabled, values.service_updates, values.billing_updates, values.marketing_enabled]
    );
    return res.json({ ...values, message: 'Preferências de notificação atualizadas.' });
  } catch (error) {
    return next(error);
  }
});

router.post('/devices', async (req, res, next) => {
  try {
    const token = String(req.body.token || '').trim();
    const platform = String(req.body.platform || 'EXPO').toUpperCase();
    const deviceName = String(req.body.deviceName || '').trim().slice(0, 120) || null;
    if (!token || token.length > 255 || !['EXPO', 'FIREBASE'].includes(platform)) {
      return res.status(400).json({ message: 'Token de dispositivo inválido.' });
    }
    await query(
      `INSERT INTO user_device_tokens (user_id, token, platform, device_name)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE platform = VALUES(platform), device_name = VALUES(device_name), last_seen_at = NOW()`,
      [req.user.id, token, platform, deviceName]
    );
    return res.status(201).json({ message: 'Dispositivo registrado para notificações.' });
  } catch (error) {
    return next(error);
  }
});

router.delete('/devices', async (req, res, next) => {
  try {
    const token = String(req.body.token || '').trim();
    if (!token) return res.status(400).json({ message: 'Informe o token do dispositivo.' });
    await query('DELETE FROM user_device_tokens WHERE user_id = ? AND token = ?', [req.user.id, token]);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const result = await query(
      'UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notificação não encontrada.' });
    }

    return res.json({ message: 'Notificação marcada como lida.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await query(
      'UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE user_id = ? AND read_at IS NULL',
      [req.user.id]
    );
    return res.json({ message: 'Notificações marcadas como lidas.' });
  } catch (error) {
    return next(error);
  }
});

export default router;
