import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { normalizeText, validateEmail } from '../services/validation.js';
import { paymentProviderReadiness } from '../services/payment-gateways.js';

const router = Router();

router.use(authenticate);

router.get('/addresses', authorize('CLIENTE'), async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, label, address, city, state, zip_code, is_default, created_at
      FROM client_addresses
      WHERE user_id = ?
      ORDER BY is_default DESC, created_at DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/addresses', authorize('CLIENTE'), async (req, res, next) => {
  const label = normalizeText(req.body.label, 60);
  const address = normalizeText(req.body.address, 180);
  const city = normalizeText(req.body.city, 90);
  const state = normalizeText(req.body.state, 2).toUpperCase();
  const zipCode = normalizeText(req.body.zipCode, 12);
  const makeDefault = Boolean(req.body.isDefault);

  if (!label || !address || !city || state.length !== 2) {
    return res.status(400).json({ message: 'Apelido, endereço, cidade e UF são obrigatórios.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute(
      'SELECT COUNT(*) AS total FROM client_addresses WHERE user_id = ?',
      [req.user.id]
    );
    const isDefault = makeDefault || Number(existing[0]?.total || 0) === 0;
    if (isDefault) {
      await connection.execute('UPDATE client_addresses SET is_default = FALSE WHERE user_id = ?', [req.user.id]);
    }
    const [result] = await connection.execute(
      `INSERT INTO client_addresses (user_id, label, address, city, state, zip_code, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, label, address, city, state, zipCode || null, isDefault]
    );
    await connection.commit();
    await auditEvent(req, 'CLIENT_ADDRESS_CREATED', { metadata: { addressId: result.insertId } });
    return res.status(201).json({ id: result.insertId, message: 'Endereço adicionado.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/addresses/:id/default', authorize('CLIENTE'), async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT id FROM client_addresses WHERE id = ? AND user_id = ? LIMIT 1',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) {
      await connection.rollback();
      return res.status(404).json({ message: 'Endereço não encontrado.' });
    }
    await connection.execute('UPDATE client_addresses SET is_default = FALSE WHERE user_id = ?', [req.user.id]);
    await connection.execute('UPDATE client_addresses SET is_default = TRUE WHERE id = ?', [req.params.id]);
    await connection.commit();
    await auditEvent(req, 'CLIENT_DEFAULT_ADDRESS_CHANGED', { metadata: { addressId: Number(req.params.id) } });
    return res.json({ message: 'Endereço principal atualizado.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.delete('/addresses/:id', authorize('CLIENTE'), async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute('DELETE FROM client_addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: 'Endereço não encontrado.' });
    }
    const [defaults] = await connection.execute(
      'SELECT id FROM client_addresses WHERE user_id = ? AND is_default = TRUE LIMIT 1',
      [req.user.id]
    );
    if (!defaults[0]) {
      const [remaining] = await connection.execute(
        'SELECT id FROM client_addresses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
        [req.user.id]
      );
      if (remaining[0]) {
        await connection.execute('UPDATE client_addresses SET is_default = TRUE WHERE id = ?', [remaining[0].id]);
      }
    }
    await connection.commit();
    await auditEvent(req, 'CLIENT_ADDRESS_REMOVED', { metadata: { addressId: Number(req.params.id) } });
    return res.json({ message: 'Endereço removido.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.get('/availability', authorize('PRESTADOR'), async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT weekday, start_time, end_time, is_active
      FROM provider_availability
      WHERE provider_id = ?
      ORDER BY weekday`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.put('/availability', authorize('PRESTADOR'), async (req, res, next) => {
  const slots = Array.isArray(req.body.slots) ? req.body.slots : [];
  const normalized = slots.map((slot) => ({
    weekday: Number(slot.weekday),
    startTime: String(slot.startTime || '').slice(0, 5),
    endTime: String(slot.endTime || '').slice(0, 5),
    isActive: Boolean(slot.isActive)
  }));
  const uniqueDays = new Set(normalized.map((slot) => slot.weekday));
  const invalid = normalized.some((slot) => slot.weekday < 0 || slot.weekday > 6 || !/^\d{2}:\d{2}$/.test(slot.startTime) || !/^\d{2}:\d{2}$/.test(slot.endTime) || slot.startTime >= slot.endTime);
  if (normalized.length !== 7 || uniqueDays.size !== 7 || invalid) {
    return res.status(400).json({ message: 'Informe horários válidos para todos os dias da semana.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const slot of normalized) {
      await connection.execute(
        `INSERT INTO provider_availability (provider_id, weekday, start_time, end_time, is_active)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE start_time = VALUES(start_time), end_time = VALUES(end_time), is_active = VALUES(is_active)`,
        [req.user.id, slot.weekday, slot.startTime, slot.endTime, slot.isActive]
      );
    }
    await connection.commit();
    await auditEvent(req, 'PROVIDER_AVAILABILITY_UPDATED');
    return res.json({ message: 'Disponibilidade atualizada.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.get('/settings', authorize('ADMIN'), async (_req, res, next) => {
  try {
    const rows = await query('SELECT setting_key, setting_value FROM platform_settings ORDER BY setting_key');
    return res.json(Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value])));
  } catch (error) {
    return next(error);
  }
});

router.put('/settings', authorize('ADMIN'), async (req, res, next) => {
  const allowRegistrations = normalizeText(req.body.allow_new_registrations, 5);
  const maintenanceNotice = normalizeText(req.body.maintenance_notice, 240);
  const supportEmail = normalizeText(req.body.support_email, 120).toLowerCase();
  const serviceSlaHours = Number(req.body.service_sla_hours);
  const paymentProvider = normalizeText(req.body.payment_provider || 'DEMO', 20).toUpperCase();
  const emailProvider = normalizeText(req.body.email_provider || 'DISABLED', 20).toUpperCase();
  const pushProvider = normalizeText(req.body.push_provider || 'DISABLED', 20).toUpperCase();
  if (!['true', 'false'].includes(allowRegistrations)) {
    return res.status(400).json({ message: 'A configuração de novos cadastros é inválida.' });
  }
  if (!validateEmail(supportEmail)) {
    return res.status(400).json({ message: 'Informe um email de suporte válido.' });
  }
  if (!Number.isInteger(serviceSlaHours) || serviceSlaHours < 1 || serviceSlaHours > 720) {
    return res.status(400).json({ message: 'O SLA deve estar entre 1 e 720 horas.' });
  }
  if (!['DEMO', 'MERCADO_PAGO', 'STRIPE'].includes(paymentProvider)
    || !['DISABLED', 'SMTP', 'RESEND'].includes(emailProvider)
    || !['DISABLED', 'EXPO', 'FIREBASE'].includes(pushProvider)) {
    return res.status(400).json({ message: 'Selecione provedores de integração válidos.' });
  }
  const paymentReadiness = paymentProviderReadiness(paymentProvider);
  if (paymentProvider !== 'DEMO' && (!paymentReadiness.checkoutConfigured || !paymentReadiness.webhookConfigured)) {
    return res.status(503).json({ message: `Configure as credenciais, URLs públicas e o segredo de webhook da integração ${paymentProvider} antes de ativá-la.` });
  }
  const entries = [
    ['allow_new_registrations', allowRegistrations],
    ['maintenance_notice', maintenanceNotice],
    ['support_email', supportEmail],
    ['service_sla_hours', String(serviceSlaHours)],
    ['payment_provider', paymentProvider],
    ['email_provider', emailProvider],
    ['push_provider', pushProvider]
  ];
  const allowedKeys = entries.map(([key]) => key);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const [key, value] of entries) {
      await connection.execute(
        `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [key, value, req.user.id]
      );
    }
    await connection.commit();
    await auditEvent(req, 'PLATFORM_SETTINGS_UPDATED', { severity: 'WARN', metadata: { keys: allowedKeys } });
    return res.json({ message: 'Configurações da plataforma atualizadas.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

export default router;
