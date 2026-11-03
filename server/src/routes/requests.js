import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  applyCashPaymentFee,
  applySystemPayment,
  generateBoletoPayload,
  generatePixPayload,
  releaseProviderPayout
} from '../services/finance.js';
import { checkScheduleAvailability } from '../services/scheduling.js';
import { calculateServiceAmounts } from '../services/fees.js';
import { createNotification } from '../services/notifications.js';
import { calculateCouponDiscount, normalizeCouponCode, validateCouponAvailability } from '../services/promotions.js';
import { config } from '../config.js';
import { createHostedCheckout, normalizePaymentProvider, refundExternalPayment } from '../services/payment-gateways.js';

const router = Router();

const validStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'];
const allowedStatusTransitions = {
  SOLICITADO: ['ACEITO', 'CANCELADO'],
  ACEITO: ['EM_ANDAMENTO', 'CANCELADO'],
  EM_ANDAMENTO: ['CONCLUIDO', 'CANCELADO'],
  CONCLUIDO: [],
  CANCELADO: []
};

const idempotentRequestSelect = `SELECT
  sr.id, sr.subtotal_amount, sr.discount_amount, sr.total_amount, sr.service_fee_rate,
  p.method, p.status, p.amount, p.provider, p.external_status, p.checkout_url,
  p.pix_code, p.pix_qr_payload, p.boleto_code, p.boleto_digitable_line,
  p.boleto_due_date, p.card_brand, p.card_last4, p.provider_fee_status,
  c.code AS coupon_code
FROM service_requests sr
JOIN payments p ON p.request_id = sr.id
LEFT JOIN coupons c ON c.id = sr.coupon_id
WHERE sr.client_id = ? AND sr.idempotency_key = ?
LIMIT 1`;

function idempotentRequestResponse(row) {
  return {
    id: row.id,
    idempotent: true,
    message: row.checkout_url
      ? 'Esta solicitação já havia sido criada. Continue no checkout seguro para concluir o pagamento.'
      : 'Esta solicitação já havia sido criada e foi recuperada com segurança.',
    payment: {
      method: row.method,
      status: row.status,
      amount: row.amount,
      provider: row.provider,
      external_status: row.external_status,
      checkout_url: row.checkout_url,
      pix_code: row.pix_code,
      pix_qr_payload: row.pix_qr_payload,
      boleto_code: row.boleto_code,
      boleto_digitable_line: row.boleto_digitable_line,
      boleto_due_date: row.boleto_due_date,
      card_brand: row.card_brand,
      card_last4: row.card_last4,
      provider_fee_status: row.provider_fee_status
    },
    promotion: row.coupon_code ? {
      code: row.coupon_code,
      subtotalAmount: row.subtotal_amount,
      discountAmount: row.discount_amount,
      totalAmount: row.total_amount
    } : null,
    commercial: {
      serviceFeeRate: Number(row.service_fee_rate || 0)
    }
  };
}

router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const idField = req.user.role === 'CLIENTE' ? 'sr.client_id' : 'sr.provider_id';
    const rows = await query(
      `SELECT
        sr.*,
        s.title AS service_title,
        client.name AS client_name,
        provider.name AS provider_name,
        p.status AS payment_status,
        p.method AS payment_method,
        p.pix_code,
        p.pix_qr_payload,
        p.boleto_code,
        p.boleto_digitable_line,
        p.boleto_due_date,
        p.card_brand,
        p.card_last4,
        p.provider AS payment_provider,
        p.external_status,
        p.checkout_url,
        p.provider_fee_status,
        p.paid_at,
        r.rating AS review_rating,
        r.comment AS review_comment,
        c.code AS coupon_code
      FROM service_requests sr
      JOIN services s ON s.id = sr.service_id
      JOIN users client ON client.id = sr.client_id
      JOIN users provider ON provider.id = sr.provider_id
      LEFT JOIN payments p ON p.request_id = sr.id
      LEFT JOIN reviews r ON r.request_id = sr.id
      LEFT JOIN coupons c ON c.id = sr.coupon_id
      WHERE ${idField} = ?
      ORDER BY sr.created_at DESC`,
      [req.user.id]
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  const { serviceId, scheduledAt, address, notes, paymentMethod = 'PIX', couponCode = '' } = req.body;
  const idempotencyKey = String(req.headers['idempotency-key'] || '').trim();

  if (!serviceId) {
    return res.status(400).json({ message: 'Informe o serviço desejado.' });
  }

  if (!['PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'BOLETO'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Forma de pagamento inválida.' });
  }
  if (idempotencyKey && !/^[A-Za-z0-9._:-]{8,80}$/.test(idempotencyKey)) {
    return res.status(400).json({ message: 'A chave de idempotência da solicitação é inválida.' });
  }
  const isOnlinePayment = paymentMethod !== 'DINHEIRO';
  let paymentProvider = 'DEMO';

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (idempotencyKey) {
      const [existing] = await connection.execute(idempotentRequestSelect, [req.user.id, idempotencyKey]);
      if (existing[0]) {
        await connection.rollback();
        return res.status(200).json(idempotentRequestResponse(existing[0]));
      }
    }

    const [providerSettings] = await connection.execute("SELECT setting_value FROM platform_settings WHERE setting_key = 'payment_provider' LIMIT 1");
    paymentProvider = normalizePaymentProvider(providerSettings[0]?.setting_value);
    if (config.isProduction && isOnlinePayment && paymentProvider === 'DEMO') {
      await connection.rollback();
      return res.status(503).json({
        message: 'O modo demonstração não pode processar pagamentos online em produção. Configure Mercado Pago ou Stripe.'
      });
    }

    const [subscriptions] = await connection.execute(
      `SELECT p.id, p.max_requests_per_month
      FROM client_subscriptions cs
      JOIN plans p ON p.id = cs.plan_id
      WHERE cs.client_id = ?
        AND cs.status = 'ATIVA'
        AND (cs.ends_at IS NULL OR cs.ends_at > NOW())
        AND p.target_role = 'CLIENTE'
        AND p.is_active = TRUE
        AND (
          p.monthly_price = 0
          OR EXISTS (
            SELECT 1
            FROM plan_billing pb
            WHERE pb.user_id = cs.client_id
              AND pb.target_role = 'CLIENTE'
              AND pb.plan_id = cs.plan_id
              AND pb.status = 'PAGO'
          )
        )
      ORDER BY cs.created_at DESC
      LIMIT 1`,
      [req.user.id]
    );
    let clientPlan = subscriptions[0];

    if (!clientPlan) {
      const [freePlans] = await connection.execute(
        `SELECT id, max_requests_per_month
        FROM plans
        WHERE target_role = 'CLIENTE' AND monthly_price = 0 AND is_active = TRUE
        ORDER BY id ASC
        LIMIT 1`
      );
      clientPlan = freePlans[0];

      if (clientPlan) {
        await connection.execute(
          `INSERT INTO client_subscriptions (client_id, plan_id, status, starts_at, ends_at)
          VALUES (?, ?, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
          [req.user.id, clientPlan.id]
        );
      }
    }

    if (clientPlan?.max_requests_per_month !== null && clientPlan?.max_requests_per_month !== undefined) {
      const [usageRows] = await connection.execute(
        `SELECT COUNT(*) AS requests_count
        FROM service_requests
        WHERE client_id = ? AND created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')`,
        [req.user.id]
      );

      if (Number(usageRows[0]?.requests_count || 0) >= Number(clientPlan.max_requests_per_month)) {
        await connection.rollback();
        return res.status(403).json({
          message: 'Você atingiu o limite mensal do seu plano de cliente. Altere o plano para solicitar mais serviços.'
        });
      }
    }

    const [services] = await connection.execute(
      `SELECT
        s.id,
        s.provider_id,
        s.title,
        s.price,
        s.duration_minutes,
        s.service_fee_rate AS service_specific_fee_rate,
        pp.service_fee_rate AS custom_service_fee_rate,
        p.commission_rate AS plan_commission_rate
      FROM services s
      LEFT JOIN provider_profiles pp ON pp.user_id = s.provider_id
      LEFT JOIN provider_subscriptions ps
        ON ps.provider_id = s.provider_id AND ps.status = 'ATIVA' AND (ps.ends_at IS NULL OR ps.ends_at > NOW())
      LEFT JOIN plans p
        ON p.id = ps.plan_id AND p.target_role = 'PRESTADOR' AND p.is_active = TRUE
      WHERE s.id = ? AND s.status = 'ATIVO'
      ORDER BY ps.created_at DESC
      LIMIT 1`,
      [serviceId]
    );
    const service = services[0];

    if (!service) {
      await connection.rollback();
      return res.status(404).json({ message: 'Serviço não encontrado ou indisponível.' });
    }

    if (scheduledAt) {
      const schedule = await checkScheduleAvailability(connection, {
        providerId: service.provider_id,
        scheduledAt,
        durationMinutes: service.duration_minutes
      });
      if (!schedule.ok) {
        await connection.rollback();
        return res.status(409).json({ message: schedule.message });
      }
    }

    const subtotalAmount = Number(service.price);
    let coupon = null;
    let discountAmount = 0;
    const normalizedCouponCode = normalizeCouponCode(couponCode);

    if (normalizedCouponCode) {
      const [couponRows] = await connection.execute('SELECT * FROM coupons WHERE code = ? LIMIT 1 FOR UPDATE', [normalizedCouponCode]);
      coupon = couponRows[0];
      const [useRows] = coupon
        ? await connection.execute('SELECT COUNT(*) AS total FROM coupon_redemptions WHERE coupon_id = ? AND user_id = ?', [coupon.id, req.user.id])
        : [[{ total: 0 }]];
      const couponError = validateCouponAvailability(coupon, { subtotal: subtotalAmount, userUses: Number(useRows[0]?.total || 0) });
      if (couponError) {
        await connection.rollback();
        return res.status(422).json({ message: couponError });
      }
      discountAmount = calculateCouponDiscount(subtotalAmount, coupon);
    }

    const discountedTotal = Number((subtotalAmount - discountAmount).toFixed(2));
    const { totalAmount, serviceFeeRate, platformFee, providerAmount } = calculateServiceAmounts(
      discountedTotal,
      service.service_specific_fee_rate,
      service.custom_service_fee_rate,
      service.plan_commission_rate
    );

    const [requestResult] = await connection.execute(
      `INSERT INTO service_requests
        (client_id, idempotency_key, service_id, provider_id, scheduled_at, address, notes, subtotal_amount, discount_amount, coupon_id, total_amount, service_fee_rate, platform_fee, provider_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        idempotencyKey || null,
        service.id,
        service.provider_id,
        scheduledAt || null,
        address || null,
        notes || null,
        subtotalAmount,
        discountAmount,
        coupon?.id || null,
        totalAmount,
        serviceFeeRate,
        platformFee,
        providerAmount
      ]
    );

    const request = {
      id: requestResult.insertId,
      provider_id: service.provider_id,
      total_amount: totalAmount,
      service_fee_rate: serviceFeeRate,
      platform_fee: platformFee,
      provider_amount: providerAmount
    };
    let paymentStatus = totalAmount === 0 ? 'PAGO' : 'PENDENTE';
    let pix = { code: null, payload: null };
    let boleto = { code: null, digitableLine: null, dueDate: null };
    let cardSummary = { brand: null, last4: null };
    let providerFeeStatus = 'NAO_APLICA';
    let gateway = {
      provider: paymentMethod === 'DINHEIRO' ? 'MANUAL' : paymentProvider,
      externalId: null,
      externalStatus: null,
      checkoutUrl: null,
      payload: null
    };

    if (paymentProvider === 'DEMO' && paymentMethod === 'PIX' && totalAmount > 0) {
      pix = generatePixPayload({ requestId: request.id, amount: totalAmount, payerName: req.user.name });
    }

    if (paymentProvider === 'DEMO' && paymentMethod === 'BOLETO' && totalAmount > 0) {
      boleto = generateBoletoPayload({ referenceId: request.id, amount: totalAmount, payerName: req.user.name });
    }

    if (paymentProvider === 'DEMO' && paymentMethod.startsWith('CARTAO')) {
      paymentStatus = 'PAGO';
      cardSummary = { brand: 'Simulado', last4: null };
    }

    if (paymentProvider !== 'DEMO' && isOnlinePayment && totalAmount > 0) {
      gateway = await createHostedCheckout(paymentProvider, {
        request: { id: request.id, totalAmount, serviceTitle: service.title },
        payer: { name: req.user.name, email: req.user.email },
        paymentMethod
      });
      paymentStatus = 'PENDENTE';
    }

    if (paymentMethod === 'DINHEIRO' && totalAmount > 0) {
      paymentStatus = 'PAGO';
      providerFeeStatus = await applyCashPaymentFee(connection, request);
    }

    await connection.execute(
      `INSERT INTO payments
        (request_id, payer_id, amount, method, status, provider, external_id, external_status, checkout_url, provider_payload, pix_code, pix_qr_payload, boleto_code, boleto_digitable_line, boleto_due_date, card_brand, card_last4, provider_fee_status, paid_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        request.id,
        req.user.id,
        totalAmount,
        paymentMethod,
        paymentStatus,
        gateway.provider,
        gateway.externalId,
        gateway.externalStatus,
        gateway.checkoutUrl,
        gateway.payload ? JSON.stringify(gateway.payload) : null,
        pix.code,
        pix.payload,
        boleto.code,
        boleto.digitableLine,
        boleto.dueDate,
        cardSummary.brand,
        cardSummary.last4,
        providerFeeStatus,
        paymentStatus === 'PAGO' ? new Date() : null
      ]
    );

    if (paymentProvider === 'DEMO' && paymentMethod.startsWith('CARTAO') && totalAmount > 0) {
      await applySystemPayment(connection, request);
    }

    if (coupon) {
      await connection.execute(
        'INSERT INTO coupon_redemptions (coupon_id, user_id, request_id, discount_amount) VALUES (?, ?, ?, ?)',
        [coupon.id, req.user.id, request.id, discountAmount]
      );
      await connection.execute('UPDATE coupons SET uses_count = uses_count + 1 WHERE id = ?', [coupon.id]);
    }

    await connection.commit();
    await createNotification({
      userId: service.provider_id,
      title: 'Nova solicitação de serviço',
      message: `${req.user.name} solicitou um novo atendimento.`,
      type: 'INFO',
      actionView: 'requests'
    });
    return res.status(201).json({
      id: request.id,
      message:
        totalAmount === 0
          ? 'Solicitação criada com desconto integral. Nenhum pagamento é necessário.'
          : gateway.checkoutUrl
            ? `Solicitação criada. Continue no ambiente seguro da ${gateway.provider === 'STRIPE' ? 'Stripe' : 'Mercado Pago'} para pagar.`
          : paymentMethod === 'PIX'
          ? 'Solicitação criada. Use o QR Code PIX para concluir o pagamento.'
          : paymentMethod === 'BOLETO'
            ? 'Solicitação criada. Use o boleto para concluir o pagamento.'
            : paymentMethod === 'DINHEIRO'
              ? 'Solicitação criada com pagamento em dinheiro ao prestador. A taxa da plataforma foi registrada.'
              : 'Solicitação criada e pagamento aprovado pelo sistema.',
      payment: {
        method: paymentMethod,
        status: paymentStatus,
        amount: totalAmount,
        pix_code: pix.code,
        pix_qr_payload: pix.payload,
        boleto_code: boleto.code,
        boleto_digitable_line: boleto.digitableLine,
        boleto_due_date: boleto.dueDate,
        card_brand: cardSummary.brand,
        card_last4: cardSummary.last4,
        provider_fee_status: providerFeeStatus,
        provider: gateway.provider,
        external_status: gateway.externalStatus,
        checkout_url: gateway.checkoutUrl
      },
      promotion: coupon ? { code: coupon.code, subtotalAmount, discountAmount, totalAmount } : null
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY' && idempotencyKey) {
      const [existing] = await connection.execute(idempotentRequestSelect, [req.user.id, idempotencyKey]);
      if (existing[0]) return res.status(200).json(idempotentRequestResponse(existing[0]));
    }
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/:id/status', authenticate, authorize('CLIENTE', 'PRESTADOR', 'ADMIN'), async (req, res, next) => {
  const { status } = req.body;

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Status inválido.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const ownershipCheck =
      req.user.role === 'PRESTADOR'
        ? 'AND sr.provider_id = ?'
        : req.user.role === 'CLIENTE'
          ? 'AND sr.client_id = ?'
          : '';
    const params = req.user.role === 'ADMIN'
      ? [req.params.id]
      : [req.params.id, req.user.id];
    const [requests] = await connection.execute(
      `SELECT
        sr.id,
        sr.client_id,
        sr.provider_id,
        sr.total_amount,
        sr.platform_fee,
        sr.provider_amount,
        sr.status,
        p.status AS payment_status,
        p.method AS payment_method,
        p.provider_fee_status,
        p.provider AS payment_provider,
        p.external_id,
        p.external_status,
        p.provider_payload
      FROM service_requests sr
      LEFT JOIN payments p ON p.request_id = sr.id
      WHERE sr.id = ? ${ownershipCheck}
      LIMIT 1
      FOR UPDATE`,
      params
    );
    const request = requests[0];

    if (!request) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }

    if (request.status === status) {
      await connection.rollback();
      return res.json({ message: 'A solicitação já está neste status.' });
    }

    if (!allowedStatusTransitions[request.status]?.includes(status)) {
      await connection.rollback();
      return res.status(409).json({
        message: `Transição de status inválida: ${request.status} -> ${status}.`
      });
    }

    if (req.user.role === 'CLIENTE') {
      if (status !== 'CANCELADO') {
        await connection.rollback();
        return res.status(403).json({ message: 'Clientes podem apenas cancelar a própria solicitação.' });
      }

      if (request.status === 'CONCLUIDO') {
        await connection.rollback();
        return res.status(409).json({ message: 'Solicitação concluída não pode ser cancelada automaticamente.' });
      }
    }

    if (status === 'CANCELADO') {
      const [existingPayouts] = await connection.execute(
        "SELECT id FROM financial_transactions WHERE request_id = ? AND type = 'REPASSE_PRESTADOR' LIMIT 1",
        [request.id]
      );

      if (existingPayouts[0]) {
        await connection.rollback();
        return res.status(409).json({
          message: 'Esta solicitação já teve repasse liberado. O cancelamento precisa ser tratado pelo administrador.'
        });
      }

      if (request.payment_status === 'PAGO' && request.payment_method !== 'DINHEIRO') {
        const refund = await refundExternalPayment({
          provider: request.payment_provider,
          externalId: request.external_id,
          providerPayload: request.provider_payload,
          requestId: request.id
        });
        await connection.execute(
          "UPDATE payments SET status = 'ESTORNADO', external_status = ? WHERE request_id = ?",
          [refund.status, request.id]
        );

        await connection.execute(
          `INSERT INTO financial_transactions (request_id, provider_id, type, amount, description)
          SELECT ?, ?, 'ESTORNO', ?, 'Pagamento estornado por cancelamento da solicitação'
          WHERE NOT EXISTS (
            SELECT 1 FROM financial_transactions
            WHERE request_id = ? AND type = 'ESTORNO'
          )`,
          [request.id, request.provider_id, request.total_amount, request.id]
        );
      }

      if (request.payment_status === 'PAGO' && request.payment_method === 'DINHEIRO') {
        const [feeRows] = await connection.execute(
          `SELECT
            COALESCE(SUM(CASE WHEN type = 'TAXA_DINHEIRO_COBRADA' THEN amount ELSE 0 END), 0) AS charged,
            COALESCE(SUM(CASE WHEN type = 'TAXA_DINHEIRO_PENDENTE' THEN amount ELSE 0 END), 0) AS pending
          FROM financial_transactions
          WHERE request_id = ?`,
          [request.id]
        );
        const charged = Number(feeRows[0]?.charged || 0);
        const pending = Number(feeRows[0]?.pending || 0);

        await connection.execute(
          "UPDATE payments SET status = 'ESTORNADO', provider_fee_status = 'NAO_APLICA' WHERE request_id = ?",
          [request.id]
        );

        await connection.execute(
          `INSERT IGNORE INTO provider_balances (provider_id, available_amount, pending_fee_amount)
          VALUES (?, 0, 0)`,
          [request.provider_id]
        );
        await connection.execute(
          `UPDATE provider_balances
          SET available_amount = available_amount + ?, pending_fee_amount = GREATEST(pending_fee_amount - ?, 0)
          WHERE provider_id = ?`,
          [charged, pending, request.provider_id]
        );

        if (charged > 0 || pending > 0) {
          await connection.execute(
            `INSERT INTO financial_transactions (request_id, provider_id, type, amount, description)
            VALUES (?, ?, 'ESTORNO', ?, 'Cancelamento em dinheiro. Taxa da plataforma estornada ou dispensada')`,
            [request.id, request.provider_id, Number((charged + pending).toFixed(2))]
          );
        }
      }
    }

    if (['ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO'].includes(status) && request.payment_status !== 'PAGO') {
      await connection.rollback();
      return res.status(403).json({
        message: 'A solicitação ainda aguarda confirmação de pagamento. O prestador só pode aceitar ou concluir após o pagamento.'
      });
    }

    await connection.execute(
      'UPDATE service_requests SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    const payoutReleased = status === 'CONCLUIDO'
      ? await releaseProviderPayout(connection, request)
      : false;

    await connection.commit();
    const statusLabels = { ACEITO: 'aceita', EM_ANDAMENTO: 'iniciada', CONCLUIDO: 'concluída', CANCELADO: 'cancelada' };
    const recipients = [request.client_id, request.provider_id].filter((id) => id && Number(id) !== Number(req.user.id));
    await Promise.all(recipients.map((userId) => createNotification({
      userId,
      title: 'Solicitação atualizada',
      message: `A solicitação #${request.id} foi ${statusLabels[status] || 'atualizada'}.`,
      type: status === 'CANCELADO' ? 'WARNING' : status === 'CONCLUIDO' ? 'SUCCESS' : 'INFO',
      actionView: 'requests'
    })));
    return res.json({
      message: payoutReleased
        ? 'Serviço finalizado e valor liberado para saque.'
        : 'Solicitação atualizada.'
    });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.delete('/:id', authenticate, authorize('CLIENTE', 'PRESTADOR'), async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const ownerField = req.user.role === 'CLIENTE' ? 'client_id' : 'provider_id';
    const [requests] = await connection.execute(
      `SELECT id, status, coupon_id
      FROM service_requests
      WHERE id = ? AND ${ownerField} = ?
      LIMIT 1
      FOR UPDATE`,
      [req.params.id, req.user.id]
    );
    const request = requests[0];

    if (!request) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }

    if (request.status !== 'CANCELADO') {
      await connection.rollback();
      return res.status(409).json({
        message: 'Por integridade do histórico, somente solicitações canceladas podem ser excluídas.'
      });
    }

    const [financialRows] = await connection.execute(
      `SELECT
        (SELECT COUNT(*) FROM financial_transactions WHERE request_id = ?) AS transactions_count,
        (SELECT COUNT(*) FROM payments WHERE request_id = ? AND status IN ('PAGO', 'ESTORNADO')) AS settled_payments_count`,
      [request.id, request.id]
    );

    if (Number(financialRows[0]?.transactions_count || 0) > 0 || Number(financialRows[0]?.settled_payments_count || 0) > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: 'Esta solicitação possui histórico financeiro consolidado e não pode ser excluída fisicamente.'
      });
    }

    await connection.execute('DELETE FROM service_request_messages WHERE request_id = ?', [request.id]);
    await connection.execute('DELETE FROM reviews WHERE request_id = ?', [request.id]);
    await connection.execute('DELETE FROM payments WHERE request_id = ?', [request.id]);
    if (request.coupon_id) {
      await connection.execute('DELETE FROM coupon_redemptions WHERE request_id = ?', [request.id]);
      await connection.execute('UPDATE coupons SET uses_count = GREATEST(0, uses_count - 1) WHERE id = ?', [request.coupon_id]);
    }
    await connection.execute('DELETE FROM service_requests WHERE id = ?', [request.id]);

    await connection.commit();
    return res.json({ message: 'Solicitação excluída do histórico.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/:id/pay', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [requests] = await connection.execute(
      `SELECT
        sr.id,
        sr.provider_id,
        sr.total_amount,
        sr.platform_fee,
        sr.provider_amount,
        p.status AS payment_status,
        p.method AS payment_method
      FROM service_requests sr
      LEFT JOIN payments p ON p.request_id = sr.id
      WHERE sr.id = ?
      LIMIT 1`,
      [req.params.id]
    );
    const request = requests[0];

    if (!request) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }

    if (!request.payment_status) {
      await connection.rollback();
      return res.status(409).json({ message: 'A solicitação não possui registro de pagamento.' });
    }

    if (request.payment_status === 'PAGO') {
      await connection.rollback();
      return res.json({ message: 'Pagamento já estava confirmado.' });
    }

    if (request.payment_status === 'ESTORNADO') {
      await connection.rollback();
      return res.status(409).json({ message: 'Pagamento estornado não pode ser confirmado novamente automaticamente.' });
    }

    await connection.execute(
      "UPDATE payments SET status = 'PAGO', paid_at = NOW() WHERE request_id = ?",
      [req.params.id]
    );
    await applySystemPayment(connection, request);

    await connection.commit();
    return res.json({ message: 'Pagamento confirmado e financeiro atualizado.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/:id/confirm-payment', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      message: 'Confirmação manual de pagamento está desativada em produção. Use a confirmação do provedor de pagamento.'
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [requests] = await connection.execute(
      `SELECT
        sr.id,
        sr.provider_id,
        sr.total_amount,
        sr.platform_fee,
        sr.provider_amount,
        p.status AS payment_status,
        p.method AS payment_method
      FROM service_requests sr
      JOIN payments p ON p.request_id = sr.id
      WHERE sr.id = ? AND sr.client_id = ?
      LIMIT 1`,
      [req.params.id, req.user.id]
    );
    const request = requests[0];

    if (!request) {
      await connection.rollback();
      return res.status(404).json({ message: 'Pagamento não encontrado.' });
    }

    if (request.payment_status === 'PAGO') {
      await connection.rollback();
      return res.json({ message: 'Pagamento já estáva confirmado.' });
    }

    if (!['PIX', 'BOLETO'].includes(request.payment_method)) {
      await connection.rollback();
      return res.status(400).json({ message: 'A confirmação manual está disponível apenas para PIX ou boleto pendente.' });
    }

    await connection.execute(
      "UPDATE payments SET status = 'PAGO', paid_at = NOW() WHERE request_id = ?",
      [req.params.id]
    );
    await applySystemPayment(connection, request);

    await connection.commit();
    return res.json({ message: 'Pagamento ' + (request.payment_method === 'BOLETO' ? 'por boleto' : 'PIX') + ' confirmado e repasse reservado ao prestador.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

export default router;
