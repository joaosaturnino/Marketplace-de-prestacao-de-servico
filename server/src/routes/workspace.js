import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { normalizeText, validateEmail } from '../services/validation.js';
import { paymentProviderReadiness } from '../services/payment-gateways.js';
import { lockProviderSchedule, validateAvailabilityBlockInput, validateWeeklyAvailability } from '../services/scheduling.js';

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

router.get('/availability/blocks', authorize('PRESTADOR'), async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, starts_at, ends_at, reason
      FROM provider_availability_blocks
      WHERE provider_id = ? AND ends_at >= NOW()
      ORDER BY starts_at`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/availability/blocks', authorize('PRESTADOR'), async (req, res, next) => {
  const validation = validateAvailabilityBlockInput(req.body);
  if (!validation.ok) return res.status(400).json({ message: validation.message });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (!await lockProviderSchedule(connection, req.user.id)) {
      await connection.rollback();
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }
    const [appointments] = await connection.execute(
      `SELECT sr.id
      FROM service_requests sr
      JOIN services s ON s.id = sr.service_id
      WHERE sr.provider_id = ?
        AND sr.status IN ('SOLICITADO', 'ACEITO', 'EM_ANDAMENTO')
        AND sr.scheduled_at < ?
        AND TIMESTAMPADD(MINUTE, COALESCE(s.duration_minutes, 60), sr.scheduled_at) > ?
      LIMIT 1
      FOR UPDATE`,
      [req.user.id, validation.value.endsAt, validation.value.startsAt]
    );
    if (appointments[0]) {
      await connection.rollback();
      return res.status(409).json({ message: 'Não é possível bloquear esse período: há um atendimento agendado.' });
    }

    const [existingBlocks] = await connection.execute(
      `SELECT id
      FROM provider_availability_blocks
      WHERE provider_id = ? AND starts_at < ? AND ends_at > ?
      LIMIT 1
      FOR UPDATE`,
      [req.user.id, validation.value.endsAt, validation.value.startsAt]
    );
    if (existingBlocks[0]) {
      await connection.rollback();
      return res.status(409).json({ message: 'Esse período já está coberto por outro bloqueio.' });
    }

    const [result] = await connection.execute(
      `INSERT INTO provider_availability_blocks (provider_id, starts_at, ends_at, reason)
      VALUES (?, ?, ?, ?)`,
      [req.user.id, validation.value.startsAt, validation.value.endsAt, validation.value.reason]
    );
    await connection.commit();
    await auditEvent(req, 'PROVIDER_AVAILABILITY_BLOCK_CREATED', { metadata: { blockId: result.insertId } });
    return res.status(201).json({ id: result.insertId, message: 'Período bloqueado na agenda.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.delete('/availability/blocks/:id', authorize('PRESTADOR'), async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (!await lockProviderSchedule(connection, req.user.id)) {
      await connection.rollback();
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }
    const [result] = await connection.execute(
      'DELETE FROM provider_availability_blocks WHERE id = ? AND provider_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bloqueio não encontrado.' });
    }
    await connection.commit();
    await auditEvent(req, 'PROVIDER_AVAILABILITY_BLOCK_REMOVED', { metadata: { blockId: Number(req.params.id) } });
    return res.json({ message: 'Bloqueio removido da agenda.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.put('/availability', authorize('PRESTADOR'), async (req, res, next) => {
  const validation = validateWeeklyAvailability(req.body?.slots);
  if (!validation.ok) return res.status(400).json({ message: validation.message });
  const normalized = validation.slots;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (!await lockProviderSchedule(connection, req.user.id)) {
      await connection.rollback();
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }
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

router.patch('/settings/service-fee', authorize('ADMIN'), async (req, res, next) => {
  const rawRate = req.body.serviceFeeRate;
  const serviceFeeRate = Number(rawRate);
  if (
    (typeof rawRate !== 'string' && typeof rawRate !== 'number')
    || (typeof rawRate === 'string' && !rawRate.trim())
    || !Number.isFinite(serviceFeeRate)
    || serviceFeeRate < 0
    || serviceFeeRate > 100
  ) {
    return res.status(400).json({ message: 'A taxa padrão da plataforma deve ficar entre 0% e 100%.' });
  }

  try {
    await query(
      `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
      VALUES ('service_fee_rate', ?, ?)
      ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
      [serviceFeeRate.toFixed(2), req.user.id]
    );
    await auditEvent(req, 'PLATFORM_SERVICE_FEE_UPDATED', {
      severity: 'WARN',
      metadata: { serviceFeeRate }
    });
    return res.json({ message: 'Taxa padrão da plataforma atualizada.', serviceFeeRate });
  } catch (error) {
    return next(error);
  }
});

router.put('/settings', authorize('ADMIN'), async (req, res, next) => {
  const allowRegistrations = normalizeText(req.body.allow_new_registrations, 5);
  const maintenanceNotice = normalizeText(req.body.maintenance_notice, 240);
  const supportEmail = normalizeText(req.body.support_email, 120).toLowerCase();
  const serviceSlaHours = Number(req.body.service_sla_hours);
  const hasServiceFeeRate = Object.prototype.hasOwnProperty.call(req.body, 'service_fee_rate');
  const serviceFeeRateInput = req.body.service_fee_rate;
  const serviceFeeRate = Number(serviceFeeRateInput);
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
  if (hasServiceFeeRate && (
    (typeof serviceFeeRateInput !== 'string' && typeof serviceFeeRateInput !== 'number')
    || (typeof serviceFeeRateInput === 'string' && !serviceFeeRateInput.trim())
    || !Number.isFinite(serviceFeeRate)
    || serviceFeeRate < 0
    || serviceFeeRate > 100
  )) {
    return res.status(400).json({ message: 'A taxa padrão por serviço deve ficar entre 0% e 100%.' });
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
  if (hasServiceFeeRate) entries.push(['service_fee_rate', serviceFeeRate.toFixed(2)]);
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
