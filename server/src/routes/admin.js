import { Router } from 'express';
import { config } from '../config.js';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createNotification } from '../services/notifications.js';
import { paymentProviderReadiness } from '../services/payment-gateways.js';
import { reconcilePendingPayments } from '../services/payment-reconciliation.js';
import { areServiceTitlesSimilar, SERVICE_TITLE_SIMILARITY_THRESHOLD } from '../services/service-matching.js';
import { calculateOperationalMetrics, parseAdminDateRange } from '../services/admin-metrics.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.post('/payments/reconcile', async (req, res, next) => {
  try {
    const result = await reconcilePendingPayments({ limit: req.body?.limit || 50, minimumAgeMinutes: 0 });
    await auditEvent(req, 'ADMIN_PAYMENT_RECONCILIATION', { severity: result.failed ? 'WARN' : 'INFO', metadata: result });
    return res.json({ message: `Reconciliação concluída: ${result.checked} verificado(s), ${result.settled} liquidado(s) e ${result.failed} falha(s).`, result });
  } catch (error) {
    return next(error);
  }
});

router.get('/system-health', async (_req, res, next) => {
  try {
    const [databaseRows, migrationRows, sessionRows, securityRows, queueRows, providerRows, webhookRows] = await Promise.all([
      query('SELECT VERSION() AS version, DATABASE() AS database_name, NOW() AS database_time'),
      query('SELECT COUNT(*) AS applied, MAX(applied_at) AS last_applied_at FROM schema_migrations'),
      query(`SELECT
        SUM(revoked_at IS NULL AND expires_at > NOW()) AS active,
        SUM(revoked_at IS NOT NULL OR expires_at <= NOW()) AS inactive
      FROM user_sessions`),
      query(`SELECT
        SUM(severity = 'ALERT') AS alerts,
        SUM(severity = 'WARN') AS warnings,
        COUNT(*) AS total
      FROM security_events
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`),
      query(`SELECT
        (SELECT COUNT(*) FROM service_requests WHERE status IN ('SOLICITADO', 'ACEITO', 'EM_ANDAMENTO')) AS active_requests,
        (SELECT COUNT(*) FROM payments WHERE status = 'PENDENTE') AS pending_payments,
        (SELECT COUNT(*) FROM support_tickets WHERE status IN ('ABERTO', 'EM_ANALISE', 'RESPONDIDO')) AS open_tickets,
        (SELECT COUNT(*) FROM withdrawals WHERE status IN ('SOLICITADO', 'PROCESSANDO')) AS pending_withdrawals,
        (SELECT COUNT(*) FROM provider_verification_requests WHERE status = 'PENDENTE') AS pending_verifications`),
      query("SELECT setting_key, setting_value FROM platform_settings WHERE setting_key IN ('payment_provider', 'email_provider', 'push_provider')"),
      query(`SELECT
        SUM(status = 'FALHOU') AS failed,
        SUM(status = 'RECEBIDO') AS processing,
        SUM(status = 'PROCESSADO') AS processed,
        MAX(received_at) AS last_received_at
      FROM payment_webhook_events
      WHERE received_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)`)
    ]);

    const memory = process.memoryUsage();
    const integrations = Object.fromEntries(providerRows.map((item) => [item.setting_key, item.setting_value]));
    integrations.payment_readiness = paymentProviderReadiness(integrations.payment_provider);
    return res.json({
      status: 'operational',
      generatedAt: new Date().toISOString(),
      application: {
        uptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
        memoryMb: Math.round(memory.rss / 1024 / 1024),
        paymentReconciliationIntervalMs: config.paymentReconciliationIntervalMs,
        metricsProtected: Boolean(config.metricsToken)
      },
      database: {
        ...databaseRows[0],
        tls_enabled: config.dbTls.enabled,
        tls_verify_certificate: config.dbTls.enabled && config.dbTls.rejectUnauthorized
      },
      migrations: migrationRows[0],
      sessions: sessionRows[0],
      security24h: securityRows[0],
      queues: queueRows[0],
      paymentWebhooks24h: webhookRows[0],
      integrations
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/overview', async (req, res, next) => {
  try {
    const dateRange = parseAdminDateRange(req.query);
    const dateFilters = [];
    const dateParams = [];
    if (dateRange.startDate) {
      dateFilters.push('created_at >= ?');
      dateParams.push(dateRange.startDate);
    }
    if (dateRange.endDate) {
      dateFilters.push('created_at < DATE_ADD(?, INTERVAL 1 DAY)');
      dateParams.push(dateRange.endDate);
    }
    const dateWhere = dateFilters.length ? `WHERE ${dateFilters.join(' AND ')}` : '';

    const [users] = await query(
      `SELECT
        SUM(role = 'CLIENTE') AS clients,
        SUM(role = 'PRESTADOR') AS providers,
        SUM(role = 'ADMIN') AS admins
      FROM users
      ${dateWhere}`,
      dateParams
    );

    const [requests] = await query(
      `SELECT
        COUNT(*) AS total_requests,
        SUM(status = 'CONCLUIDO') AS completed_requests,
        SUM(status IN ('ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO')) AS provider_responded_requests,
        SUM(status = 'CANCELADO') AS cancelled_requests,
        COALESCE(SUM(subtotal_amount), 0) AS subtotal_volume,
        COALESCE(SUM(discount_amount), 0) AS promotional_discounts,
        COALESCE(SUM(total_amount), 0) AS gross_volume,
        COALESCE(SUM(platform_fee), 0) AS platform_revenue,
        COALESCE(SUM(provider_amount), 0) AS provider_payable
      FROM service_requests
      ${dateWhere}`,
      dateParams
    );

    const [payments] = await query(
      `SELECT
        COALESCE(SUM(status = 'PAGO'), 0) AS paid,
        COALESCE(SUM(status = 'PENDENTE'), 0) AS pending,
        COALESCE(SUM(CASE WHEN status = 'PAGO' THEN amount ELSE 0 END), 0) AS paid_amount,
        COALESCE(SUM(CASE WHEN status = 'PENDENTE' THEN amount ELSE 0 END), 0) AS pending_amount
      FROM payments
      ${dateWhere}`,
      dateParams
    );

    const [quality] = await query(
      `SELECT
        COUNT(*) AS reviews,
        COALESCE(ROUND(AVG(rating), 2), 0) AS average_rating
      FROM reviews
      ${dateWhere}`,
      dateParams
    );

    return res.json({
      users,
      requests: { ...requests, ...calculateOperationalMetrics(requests) },
      payments,
      quality,
      filters: dateRange
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/requests', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        sr.id,
        sr.status,
        sr.subtotal_amount,
        sr.discount_amount,
        sr.total_amount,
        sr.service_fee_rate,
        sr.platform_fee,
        sr.provider_amount,
        sr.created_at,
        s.title AS service_title,
        client.name AS client_name,
        provider.name AS provider_name,
        p.status AS payment_status,
        p.method AS payment_method,
        p.pix_code,
        p.boleto_code,
        p.boleto_digitable_line,
        p.boleto_due_date,
        p.card_brand,
        p.card_last4,
        p.provider_fee_status,
        p.paid_at,
        r.rating AS review_rating
      FROM service_requests sr
      JOIN services s ON s.id = sr.service_id
      JOIN users client ON client.id = sr.client_id
      JOIN users provider ON provider.id = sr.provider_id
      LEFT JOIN payments p ON p.request_id = sr.id
      LEFT JOIN reviews r ON r.request_id = sr.id
      ORDER BY sr.created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.get('/transactions', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, request_id, provider_id, type, amount, description, created_at
      FROM financial_transactions
      ORDER BY created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.get('/withdrawals', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        w.id,
        w.provider_id,
        w.amount,
        w.method,
        w.status,
        w.created_at,
        w.paid_at,
        u.name AS provider_name,
        u.email AS provider_email,
        ppa.pix_key,
        ppa.bank_name,
        ppa.agency,
        ppa.account_number,
        ppa.account_type,
        ppa.holder_name,
        ppa.document
      FROM withdrawals w
      JOIN users u ON u.id = w.provider_id
      LEFT JOIN provider_payout_accounts ppa ON ppa.provider_id = w.provider_id
      ORDER BY w.created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.patch('/withdrawals/:id/status', async (req, res, next) => {
  const { status } = req.body;

  if (!['PROCESSANDO', 'PAGO', 'RECUSADO'].includes(status)) {
    return res.status(400).json({ message: 'Status de saque inválido.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [withdrawals] = await connection.execute(
      `SELECT id, provider_id, amount, status
      FROM withdrawals
      WHERE id = ?
      LIMIT 1
      FOR UPDATE`,
      [req.params.id]
    );
    const withdrawal = withdrawals[0];

    if (!withdrawal) {
      await connection.rollback();
      return res.status(404).json({ message: 'Saque não encontrado.' });
    }

    if (withdrawal.status === 'PAGO' && status !== 'PAGO') {
      await connection.rollback();
      return res.status(409).json({ message: 'Saque pago não pode ser alterado automaticamente.' });
    }

    if (withdrawal.status === 'RECUSADO' && status !== 'RECUSADO') {
      await connection.rollback();
      return res.status(409).json({ message: 'Saque recusado precisa ser solicitado novamente pelo prestador.' });
    }

    if (status === 'RECUSADO' && withdrawal.status !== 'RECUSADO') {
      await connection.execute(
        `INSERT IGNORE INTO provider_balances (provider_id, available_amount, pending_fee_amount)
        VALUES (?, 0, 0)`,
        [withdrawal.provider_id]
      );
      await connection.execute(
        'UPDATE provider_balances SET available_amount = available_amount + ? WHERE provider_id = ?',
        [withdrawal.amount, withdrawal.provider_id]
      );
      await connection.execute(
        `INSERT INTO financial_transactions (provider_id, type, amount, description)
        VALUES (?, 'ESTORNO', ?, 'Saque recusado. Valor devolvido ao saldo do prestador')`,
        [withdrawal.provider_id, withdrawal.amount]
      );
    }

    await connection.execute(
      `UPDATE withdrawals
      SET status = ?, paid_at = CASE WHEN ? = 'PAGO' THEN NOW() ELSE paid_at END
      WHERE id = ?`,
      [status, status, req.params.id]
    );

    await connection.commit();
    await auditEvent(req, 'ADMIN_WITHDRAWAL_STATUS_CHANGED', {
      metadata: { withdrawalId: Number(req.params.id), status }
    });
    return res.json({ message: 'Status do saque atualizado.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.status,
        u.failed_login_attempts,
        u.locked_until,
        u.last_login_at,
        u.password_changed_at,
        u.created_at,
        COALESCE(cp.phone, pp.phone) AS phone,
        COALESCE(cp.city, pp.city) AS city,
        COALESCE(cp.state, pp.state) AS state,
        pp.document,
        pp.rating,
        pp.service_fee_rate,
        pp.is_verified,
        COALESCE(
          pp.service_fee_rate,
          (SELECT CAST(setting_value AS DECIMAL(5,2)) FROM platform_settings WHERE setting_key = 'service_fee_rate'),
          12.00
        ) AS effective_service_fee_rate,
        (SELECT COUNT(*) FROM services s WHERE s.provider_id = u.id) AS services_count,
        (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
          FROM services s
          JOIN service_categories c ON c.id = s.category_id
          WHERE s.provider_id = u.id) AS service_types,
        (SELECT COUNT(*) FROM service_requests sr WHERE sr.client_id = u.id OR sr.provider_id = u.id) AS requests_count,
        (SELECT COALESCE(SUM(sr.total_amount), 0) FROM service_requests sr WHERE sr.client_id = u.id OR sr.provider_id = u.id) AS gross_volume
      FROM users u
      LEFT JOIN client_profiles cp ON cp.user_id = u.id
      LEFT JOIN provider_profiles pp ON pp.user_id = u.id
      ORDER BY u.created_at DESC`
    );

    const providerIds = rows.filter((row) => row.role === 'PRESTADOR').map((row) => row.id);
    const services = providerIds.length
      ? await query(
        `SELECT s.id, s.provider_id, s.title, c.name AS category_name, s.status, s.service_fee_rate
        FROM services s
        JOIN service_categories c ON c.id = s.category_id
        WHERE s.provider_id IN (${providerIds.map(() => '?').join(', ')})
        ORDER BY s.title`,
        providerIds
      )
      : [];
    const servicesByProvider = services.reduce((grouped, service) => {
      const providerServices = grouped.get(service.provider_id) || [];
      providerServices.push(service);
      grouped.set(service.provider_id, providerServices);
      return grouped;
    }, new Map());

    return res.json(rows.map((row) => ({
      ...row,
      services: servicesByProvider.get(row.id) || []
    })));
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['ATIVO', 'BLOQUEADO'].includes(status)) {
      return res.status(400).json({ message: 'Status inválido.' });
    }

    if (Number(req.params.id) === req.user.id && status === 'BLOQUEADO') {
      return res.status(400).json({ message: 'Você não pode bloquear sua própria conta.' });
    }

    const result = await query(
      `UPDATE users
      SET status = ?,
        locked_until = CASE WHEN ? = 'ATIVO' THEN NULL ELSE locked_until END,
        failed_login_attempts = CASE WHEN ? = 'ATIVO' THEN 0 ELSE failed_login_attempts END
      WHERE id = ?`,
      [status, status, status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    await auditEvent(req, 'ADMIN_USER_STATUS_CHANGED', {
      userId: Number(req.params.id),
      severity: status === 'BLOQUEADO' ? 'WARN' : 'INFO',
      metadata: { status }
    });
    await createNotification({
      userId: Number(req.params.id),
      title: status === 'ATIVO' ? 'Conta ativada' : 'Conta bloqueada',
      message: status === 'ATIVO'
        ? 'Sua conta foi ativada pela administração.'
        : 'Sua conta foi bloqueada pela administração.',
      type: status === 'ATIVO' ? 'SUCCESS' : 'DANGER',
      actionView: 'security'
    });
    return res.json({ message: 'Status do usuário atualizado.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/providers/:id/verification', async (req, res, next) => {
  try {
    const { isVerified } = req.body;

    const result = await query(
      `UPDATE provider_profiles pp
      JOIN users u ON u.id = pp.user_id
      SET pp.is_verified = ?
      WHERE pp.user_id = ? AND u.role = 'PRESTADOR'`,
      [Boolean(isVerified), req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }

    await auditEvent(req, 'ADMIN_PROVIDER_VERIFICATION_CHANGED', {
      userId: Number(req.params.id),
      metadata: { isVerified: Boolean(isVerified) }
    });
    return res.json({ message: 'Verificação do prestador atualizada.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/providers/:id/service-fee', async (req, res, next) => {
  try {
    const rawRate = req.body.serviceFeeRate;
    const serviceFeeRate = rawRate === null || rawRate === '' ? null : Number(rawRate);

    if (serviceFeeRate !== null && (!Number.isFinite(serviceFeeRate) || serviceFeeRate < 0 || serviceFeeRate > 100)) {
      return res.status(400).json({ message: 'A taxa de serviço deve ficar entre 0% e 100%.' });
    }

    const result = await query(
      `UPDATE provider_profiles pp
      JOIN users u ON u.id = pp.user_id
      SET pp.service_fee_rate = ?
      WHERE pp.user_id = ? AND u.role = 'PRESTADOR'`,
      [serviceFeeRate, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }

    await auditEvent(req, 'ADMIN_PROVIDER_SERVICE_FEE_CHANGED', {
      userId: Number(req.params.id),
      metadata: { serviceFeeRate }
    });
    await createNotification({
      userId: Number(req.params.id),
      title: 'Taxa de serviço atualizada',
      message: serviceFeeRate === null
        ? 'Sua taxa personalizada foi removida. As taxas específicas do serviço, da categoria ou da plataforma serão aplicadas conforme a regra vigente.'
        : `A taxa administrativa dos seus serviços foi definida em ${serviceFeeRate.toFixed(2)}%.`,
      type: 'INFO',
      actionView: 'finance'
    });

    return res.json({
      message: serviceFeeRate === null
        ? 'Taxa personalizada removida. As taxas específicas do serviço, da categoria ou da plataforma serão aplicadas conforme a regra vigente.'
        : 'Taxa de serviço do prestador atualizada.',
      serviceFeeRate
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/services/:id/service-fee', async (req, res, next) => {
  let connection;
  let transactionStarted = false;
  try {
    const rawRate = req.body.serviceFeeRate;
    const serviceFeeRate = rawRate === null || rawRate === '' ? null : Number(rawRate);

    if (serviceFeeRate !== null && (
      (typeof rawRate !== 'string' && typeof rawRate !== 'number')
      || (typeof rawRate === 'string' && !rawRate.trim())
      || !Number.isFinite(serviceFeeRate)
      || serviceFeeRate < 0
      || serviceFeeRate > 100
    )) {
      return res.status(400).json({ message: 'A taxa específica deve ficar entre 0% e 100%.' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [services] = await connection.execute(
      `SELECT s.id, s.provider_id, s.title, s.category_id
      FROM services s
      JOIN users u ON u.id = s.provider_id AND u.role = 'PRESTADOR'
      WHERE s.id = ?
      LIMIT 1
      FOR UPDATE`,
      [req.params.id]
    );
    const service = services[0];
    if (!service) {
      await connection.rollback();
      return res.status(404).json({ message: 'Serviço não encontrado.' });
    }

    let updatedServices = [service];
    if (serviceFeeRate !== null) {
      const [categoryServices] = await connection.execute(
        `SELECT id, provider_id, title
        FROM services
        WHERE category_id = ?
        FOR UPDATE`,
        [service.category_id]
      );
      updatedServices = categoryServices.filter((candidate) => (
        Number(candidate.id) === Number(service.id)
        || areServiceTitlesSimilar(service.title, candidate.title)
      ));
    }

    const serviceIds = updatedServices.map((item) => item.id);
    await connection.execute(
      `UPDATE services SET service_fee_rate = ? WHERE id IN (${serviceIds.map(() => '?').join(', ')})`,
      [serviceFeeRate, ...serviceIds]
    );
    await connection.commit();
    transactionStarted = false;

    await auditEvent(req, 'ADMIN_SERVICE_FEE_CHANGED', {
      userId: service.provider_id,
      metadata: {
        serviceId: service.id,
        serviceTitle: service.title,
        serviceFeeRate,
        updatedServiceCount: updatedServices.length,
        matchingScope: serviceFeeRate === null ? null : 'same_category',
        similarityThreshold: serviceFeeRate === null ? null : SERVICE_TITLE_SIMILARITY_THRESHOLD
      }
    });
    const providerIds = [...new Set(updatedServices.map((item) => item.provider_id))];
    for (const providerId of providerIds) {
      await createNotification({
        userId: providerId,
        title: 'Taxa de serviço atualizada',
        message: serviceFeeRate === null
          ? `O serviço “${service.title}” voltou a usar a taxa da categoria, do prestador ou da plataforma.`
          : updatedServices.length > 1
            ? `A taxa de ${serviceFeeRate.toFixed(2)}% foi aplicada ao serviço “${service.title}” e a mais ${updatedServices.length - 1} serviço(s) similar(es) da categoria.`
            : `A taxa administrativa do serviço “${service.title}” foi definida em ${serviceFeeRate.toFixed(2)}%.`,
        type: 'INFO',
        actionView: 'finance'
      });
    }

    return res.json({
      message: serviceFeeRate === null
        ? 'Taxa atualizada: a taxa específica foi removida somente deste serviço.'
        : `Taxa atualizada em ${updatedServices.length} serviço(s) correspondentes da mesma categoria.`,
      serviceId: service.id,
      serviceFeeRate,
      updatedServiceCount: updatedServices.length
    });
  } catch (error) {
    if (connection && transactionStarted) await connection.rollback();
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

export default router;
