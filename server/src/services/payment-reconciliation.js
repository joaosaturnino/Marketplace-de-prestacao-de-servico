import { config } from '../config.js';
import { pool, query } from '../db.js';
import { settleRequestPayment } from './finance.js';
import { fetchExternalPaymentStatus } from './payment-gateways.js';

let running = false;
let timer = null;

export async function reconcilePendingPayments({ limit = 50, minimumAgeMinutes = 2 } = {}) {
  if (running) return { skipped: true, reason: 'already_running', checked: 0, settled: 0, failed: 0 };
  running = true;
  const summary = { skipped: false, checked: 0, settled: 0, updated: 0, failed: 0, errors: [] };
  try {
    const payments = await query(
      `SELECT id, request_id, provider, external_id, external_status
      FROM payments
      WHERE status = 'PENDENTE'
        AND provider IN ('MERCADO_PAGO', 'STRIPE')
        AND created_at <= DATE_SUB(NOW(), INTERVAL ? MINUTE)
      ORDER BY created_at ASC
      LIMIT ?`,
      [Math.max(0, Number(minimumAgeMinutes) || 0), Math.min(200, Math.max(1, Number(limit) || 50))]
    );

    for (const payment of payments) {
      summary.checked += 1;
      try {
        const external = await fetchExternalPaymentStatus({
          provider: payment.provider,
          externalId: payment.external_id,
          requestId: payment.request_id
        });
        if (external.paid) {
          const connection = await pool.getConnection();
          try {
            await connection.beginTransaction();
            const result = await settleRequestPayment(connection, {
              requestId: payment.request_id,
              provider: payment.provider,
              externalId: external.externalId,
              externalStatus: external.status,
              providerPayload: external.payload
            });
            await connection.commit();
            if (result.settled) summary.settled += 1;
          } catch (error) {
            await connection.rollback();
            throw error;
          } finally {
            connection.release();
          }
        } else {
          await query(
            `UPDATE payments
            SET external_id = COALESCE(?, external_id),
                external_status = ?,
                provider_payload = IF(
                  ? IS NULL,
                  provider_payload,
                  JSON_SET(COALESCE(provider_payload, JSON_OBJECT()), '$.last_external_status', CAST(? AS JSON))
                )
            WHERE id = ? AND status = 'PENDENTE'`,
            [
              external.externalId,
              external.status,
              external.payload ? JSON.stringify(external.payload) : null,
              external.payload ? JSON.stringify(external.payload) : null,
              payment.id
            ]
          );
          summary.updated += 1;
        }
      } catch (error) {
        summary.failed += 1;
        summary.errors.push({ paymentId: payment.id, message: String(error.message || error).slice(0, 180) });
      }
    }
    return summary;
  } finally {
    running = false;
  }
}

export function startPaymentReconciliationScheduler() {
  const intervalMs = Number(config.paymentReconciliationIntervalMs || 0);
  if (!Number.isFinite(intervalMs) || intervalMs < 60_000 || timer) return null;
  timer = setInterval(() => {
    reconcilePendingPayments().then((summary) => {
      if (summary.checked || summary.failed) console.log(JSON.stringify({ event: 'payment_reconciliation', ...summary, errors: summary.errors?.slice(0, 5) }));
    }).catch((error) => console.error('Falha na reconciliação de pagamentos:', error.message));
  }, intervalMs);
  timer.unref();
  return timer;
}

export function stopPaymentReconciliationScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}
