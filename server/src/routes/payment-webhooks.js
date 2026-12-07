import crypto from 'node:crypto';
import { Router } from 'express';
import { config } from '../config.js';
import { pool, query } from '../db.js';
import { settleRequestPayment } from '../services/finance.js';
import { fetchMercadoPagoPayment, verifyMercadoPagoSignature, verifyStripeSignature } from '../services/payment-gateways.js';

const router = Router();

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function hashPayload(rawBody) {
  return crypto.createHash('sha256').update(rawBody).digest('hex');
}

function parseRawJson(rawBody) {
  try { return JSON.parse(rawBody); } catch {
    const error = new Error('Payload JSON inválido.');
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }
}

function readRawBody(req) {
  if (!Buffer.isBuffer(req.body)) {
    const error = new Error('O webhook exige Content-Type application/json.');
    error.statusCode = 415;
    error.expose = true;
    throw error;
  }
  return req.body.toString('utf8');
}

export async function reservePaymentWebhookEvent({ provider, eventId, eventType, payloadHash, queryFn = query }) {
  const result = await queryFn(
    `INSERT IGNORE INTO payment_webhook_events (provider, event_id, event_type, payload_hash)
    VALUES (?, ?, ?, ?)`,
    [provider, String(eventId), eventType || null, payloadHash]
  );
  if (result.affectedRows > 0) return true;
  const retry = await queryFn(
    `UPDATE payment_webhook_events
    SET status = 'RECEBIDO', error_message = NULL, processed_at = NULL, payload_hash = ?
    WHERE provider = ? AND event_id = ? AND status = 'FALHOU'`,
    [payloadHash, provider, String(eventId)]
  );
  return retry.affectedRows > 0;
}

async function finishEvent(provider, eventId, status, errorMessage = null) {
  await query(
    `UPDATE payment_webhook_events
    SET status = ?, error_message = ?, processed_at = NOW()
    WHERE provider = ? AND event_id = ?`,
    [status, errorMessage ? String(errorMessage).slice(0, 500) : null, provider, String(eventId)]
  );
}

async function updateExternalStatus({ provider, requestId, externalId, externalStatus, payload }) {
  await query(
    `UPDATE payments
    SET external_id = COALESCE(?, external_id),
        external_status = ?,
        provider_payload = JSON_SET(COALESCE(provider_payload, JSON_OBJECT()), '$.last_external_status', CAST(? AS JSON))
    WHERE request_id = ? AND provider = ?`,
    [externalId || null, externalStatus || null, JSON.stringify(payload || {}), requestId, provider]
  );
}

async function settle({ provider, requestId, externalId, externalStatus, payload }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await settleRequestPayment(connection, {
      requestId,
      provider,
      externalId,
      externalStatus,
      providerPayload: payload
    });
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

router.post('/stripe', asyncRoute(async (req, res, next) => {
  const rawBody = readRawBody(req);
  const signature = req.headers['stripe-signature'];
  if (!config.integrations.stripe.webhookSecret || !verifyStripeSignature(rawBody, signature, config.integrations.stripe.webhookSecret)) {
    return res.status(401).json({ message: 'Assinatura Stripe inválida.' });
  }

  const event = parseRawJson(rawBody);
  if (!event.id) return res.status(400).json({ message: 'Evento Stripe sem identificador.' });
  const reserved = await reservePaymentWebhookEvent({ provider: 'STRIPE', eventId: event.id, eventType: event.type, payloadHash: hashPayload(rawBody) });
  if (!reserved) return res.status(200).json({ received: true, duplicate: true });

  try {
    const session = event.data?.object || {};
    const requestId = Number(session.client_reference_id || session.metadata?.request_id);
    const paidEvent = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)
      && session.payment_status === 'paid';
    if (!requestId) {
      await finishEvent('STRIPE', event.id, 'IGNORADO');
      return res.status(200).json({ received: true, ignored: true });
    }
    if (paidEvent) {
      await settle({ provider: 'STRIPE', requestId, externalId: session.id, externalStatus: session.payment_status, payload: { event_id: event.id, payment_intent: session.payment_intent } });
    } else {
      await updateExternalStatus({ provider: 'STRIPE', requestId, externalId: session.id, externalStatus: session.payment_status || session.status || event.type, payload: { event_id: event.id } });
    }
    await finishEvent('STRIPE', event.id, 'PROCESSADO');
    return res.status(200).json({ received: true });
  } catch (error) {
    await finishEvent('STRIPE', event.id, 'FALHOU', error.message);
    return next(error);
  }
}));

router.post('/mercado-pago', asyncRoute(async (req, res, next) => {
  const rawBody = readRawBody(req);
  const event = parseRawJson(rawBody);
  const dataId = req.query['data.id'] || event.data?.id;
  const requestIdHeader = req.headers['x-request-id'];
  const signature = req.headers['x-signature'];
  if (!config.integrations.mercadoPago.webhookSecret || !verifyMercadoPagoSignature({ dataId, requestId: requestIdHeader, signatureHeader: signature, secret: config.integrations.mercadoPago.webhookSecret })) {
    return res.status(401).json({ message: 'Assinatura Mercado Pago inválida.' });
  }

  const eventId = event.id || `${event.type || 'payment'}:${dataId}`;
  const reserved = await reservePaymentWebhookEvent({ provider: 'MERCADO_PAGO', eventId, eventType: event.action || event.type, payloadHash: hashPayload(rawBody) });
  if (!reserved) return res.status(200).json({ received: true, duplicate: true });

  try {
    if (event.type !== 'payment' || !dataId) {
      await finishEvent('MERCADO_PAGO', eventId, 'IGNORADO');
      return res.status(200).json({ received: true, ignored: true });
    }
    const payment = await fetchMercadoPagoPayment(dataId);
    const requestId = Number(payment.external_reference || payment.metadata?.request_id);
    if (!requestId) {
      await finishEvent('MERCADO_PAGO', eventId, 'IGNORADO');
      return res.status(200).json({ received: true, ignored: true });
    }
    if (payment.status === 'approved') {
      await settle({ provider: 'MERCADO_PAGO', requestId, externalId: String(payment.id), externalStatus: payment.status, payload: { event_id: eventId, status_detail: payment.status_detail } });
    } else {
      await updateExternalStatus({ provider: 'MERCADO_PAGO', requestId, externalId: String(payment.id), externalStatus: payment.status, payload: { event_id: eventId, status_detail: payment.status_detail } });
    }
    await finishEvent('MERCADO_PAGO', eventId, 'PROCESSADO');
    return res.status(200).json({ received: true });
  } catch (error) {
    await finishEvent('MERCADO_PAGO', eventId, 'FALHOU', error.message);
    return next(error);
  }
}));

export default router;
