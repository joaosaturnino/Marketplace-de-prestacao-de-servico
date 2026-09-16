import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createNotification } from '../services/notifications.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [users] = await query(
      `SELECT
        SUM(role = 'CLIENTE') AS clients,
        SUM(role = 'PRESTADOR') AS providers,
        SUM(role = 'ADMIN') AS admins
      FROM users`
    );

    const [requests] = await query(
      `SELECT
        COUNT(*) AS total_requests,
        SUM(status = 'CONCLUIDO') AS completed_requests,
        COALESCE(SUM(total_amount), 0) AS gross_volume,
        COALESCE(SUM(platform_fee), 0) AS platform_revenue,
        COALESCE(SUM(provider_amount), 0) AS provider_payable
      FROM service_requests`
    );

    const [payments] = await query(
      `SELECT
        COALESCE(SUM(status = 'PAGO'), 0) AS paid,
        COALESCE(SUM(status = 'PENDENTE'), 0) AS pending,
        COALESCE(SUM(CASE WHEN status = 'PAGO' THEN amount ELSE 0 END), 0) AS paid_amount,
        COALESCE(SUM(CASE WHEN status = 'PENDENTE' THEN amount ELSE 0 END), 0) AS pending_amount
      FROM payments`
    );

    const [quality] = await query(
      `SELECT
        COUNT(*) AS reviews,
        COALESCE(ROUND(AVG(rating), 2), 0) AS average_rating
      FROM reviews`
    );

    return res.json({ users, requests, payments, quality });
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
        sr.total_amount,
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

router.get('/plan-billing', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        pb.id,
        pb.user_id,
        pb.target_role,
        pb.plan_id,
        pb.amount,
        pb.late_fee_rate,
        pb.status,
        pb.boleto_code,
        pb.digitable_line,
        pb.due_date,
        pb.paid_at,
        pb.canceled_at,
        pb.created_at,
        u.name AS user_name,
        u.email AS user_email,
        p.name AS plan_name
      FROM plan_billing pb
      JOIN users u ON u.id = pb.user_id
      JOIN plans p ON p.id = pb.plan_id
      ORDER BY pb.created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.patch('/plan-billing/:id/status', async (req, res, next) => {
  const { status } = req.body;

  if (!['PAGO', 'CANCELADO'].includes(status)) {
    return res.status(400).json({ message: 'Status de boleto invalido.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [billings] = await connection.execute(
      `SELECT id, user_id, target_role, plan_id, status
      FROM plan_billing
      WHERE id = ?
      LIMIT 1
      FOR UPDATE`,
      [req.params.id]
    );
    const billing = billings[0];

    if (!billing) {
      await connection.rollback();
      return res.status(404).json({ message: 'Boleto não encontrado.' });
    }

    if (billing.status !== 'PENDENTE') {
      await connection.rollback();
      return res.status(409).json({ message: 'Este boleto já foi finalizado.' });
    }

    await connection.execute(
      `UPDATE plan_billing
      SET status = ?,
        paid_at = CASE WHEN ? = 'PAGO' THEN NOW() ELSE paid_at END,
        canceled_at = CASE WHEN ? = 'CANCELADO' THEN NOW() ELSE canceled_at END
      WHERE id = ?`,
      [status, status, status, billing.id]
    );

    const subscriptionTable = billing.target_role === 'CLIENTE' ? 'client_subscriptions' : 'provider_subscriptions';
    const userField = billing.target_role === 'CLIENTE' ? 'client_id' : 'provider_id';

    if (status === 'PAGO') {
      await connection.execute(
        `UPDATE ${subscriptionTable}
        SET status = 'CANCELADA', ends_at = NOW()
        WHERE ${userField} = ? AND status = 'ATIVA'`,
        [billing.user_id]
      );
      await connection.execute(
        `INSERT INTO ${subscriptionTable} (${userField}, plan_id, status, starts_at, ends_at)
        VALUES (?, ?, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
        [billing.user_id, billing.plan_id]
      );
    }

    await connection.commit();
    await auditEvent(req, 'ADMIN_PLAN_BILLING_STATUS_CHANGED', {
      metadata: { billingId: billing.id, status }
    });
    return res.json({
      message: status === 'PAGO'
        ? 'Boleto marcado como pago e assinatura ativada.'
        : 'Boleto cancelado. A assinatura atual foi preservada.'
    });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/plan-billing/:id', async (req, res, next) => {
  const { dueDate, lateFeeRate } = req.body;
  const normalizedLateFeeRate = Number(lateFeeRate || 0);
  const parsedDueDate = new Date(`${dueDate}T00:00:00`);

  if (!dueDate || Number.isNaN(parsedDueDate.getTime())) {
    return res.status(400).json({ message: 'Informe uma data de vencimento valida.' });
  }

  if (!Number.isFinite(normalizedLateFeeRate) || normalizedLateFeeRate < 0 || normalizedLateFeeRate > 100) {
    return res.status(400).json({ message: 'Multa por vencimento deve ficar entre 0% e 100%.' });
  }

  try {
    const result = await query(
      `UPDATE plan_billing
      SET due_date = ?, late_fee_rate = ?
      WHERE id = ? AND status = 'PENDENTE'`,
      [dueDate, normalizedLateFeeRate, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Boleto pendente não encontrado.' });
    }

    await auditEvent(req, 'ADMIN_PLAN_BILLING_RULES_CHANGED', {
      metadata: { billingId: Number(req.params.id), dueDate, lateFeeRate: normalizedLateFeeRate }
    });
    return res.json({ message: 'Vencimento e multa do boleto atualizados.' });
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
    return res.status(400).json({ message: 'Status de saque invalido.' });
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
        pp.is_verified,
        COALESCE(provider_plan.name, client_plan.name) AS plan_name,
        COALESCE(provider_plan.commission_rate, client_plan.commission_rate) AS commission_rate,
        (SELECT COUNT(*) FROM services s WHERE s.provider_id = u.id) AS services_count,
        (SELECT COUNT(*) FROM service_requests sr WHERE sr.client_id = u.id OR sr.provider_id = u.id) AS requests_count,
        (SELECT COALESCE(SUM(sr.total_amount), 0) FROM service_requests sr WHERE sr.client_id = u.id OR sr.provider_id = u.id) AS gross_volume
      FROM users u
      LEFT JOIN client_profiles cp ON cp.user_id = u.id
      LEFT JOIN provider_profiles pp ON pp.user_id = u.id
      LEFT JOIN provider_subscriptions ps ON ps.provider_id = u.id AND ps.status = 'ATIVA'
      LEFT JOIN plans provider_plan ON provider_plan.id = ps.plan_id
      LEFT JOIN client_subscriptions cs ON cs.client_id = u.id AND cs.status = 'ATIVA'
      LEFT JOIN plans client_plan ON client_plan.id = cs.plan_id
      ORDER BY u.created_at DESC`
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['ATIVO', 'BLOQUEADO'].includes(status)) {
      return res.status(400).json({ message: 'Status invalido.' });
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

export default router;
