import crypto from 'node:crypto';
import { config } from '../config.js';

export const PAYMENT_PROVIDERS = ['DEMO', 'MERCADO_PAGO', 'STRIPE'];

function gatewayError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.expose = true;
  return error;
}

function secureEqual(first, second) {
  const left = Buffer.from(String(first || ''), 'utf8');
  const right = Buffer.from(String(second || ''), 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function parseSignatureParts(header) {
  return String(header || '').split(',').reduce((parts, item) => {
    const separator = item.indexOf('=');
    if (separator > 0) {
      const key = item.slice(0, separator).trim();
      const value = item.slice(separator + 1).trim();
      parts[key] = parts[key] ? [...parts[key], value] : [value];
    }
    return parts;
  }, {});
}

export function normalizePaymentProvider(value) {
  const provider = String(value || 'DEMO').trim().toUpperCase();
  return PAYMENT_PROVIDERS.includes(provider) ? provider : 'DEMO';
}

export function paymentProviderReadiness(providerValue) {
  const provider = normalizePaymentProvider(providerValue);
  if (provider === 'MERCADO_PAGO') {
    return {
      provider,
      checkoutConfigured: Boolean(config.integrations.mercadoPago.accessToken && config.integrations.publicApiUrl),
      webhookConfigured: Boolean(config.integrations.mercadoPago.webhookSecret)
    };
  }
  if (provider === 'STRIPE') {
    return {
      provider,
      checkoutConfigured: Boolean(config.integrations.stripe.secretKey && config.integrations.publicWebUrl),
      webhookConfigured: Boolean(config.integrations.stripe.webhookSecret)
    };
  }
  return { provider, checkoutConfigured: !config.isProduction, webhookConfigured: !config.isProduction };
}

export function assertPaymentProviderReady(providerValue) {
  const readiness = paymentProviderReadiness(providerValue);
  if (!readiness.checkoutConfigured || !readiness.webhookConfigured) {
    throw gatewayError(`A integração ${readiness.provider} ainda não possui todas as credenciais e URLs obrigatórias.`, 503);
  }
  return readiness.provider;
}

async function providerFetch(url, options, provider) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12_000) });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text.slice(0, 500) }; }
  if (!response.ok) {
    const detail = data.message || data.error?.message || data.error || `HTTP ${response.status}`;
    throw gatewayError(`${provider} recusou a operação financeira: ${detail}`);
  }
  return data;
}

async function createMercadoPagoCheckout({ request, payer, paymentMethod }) {
  const body = {
    items: [{
      id: String(request.id),
      title: request.serviceTitle || `Serviço #${request.id}`,
      quantity: 1,
      currency_id: 'BRL',
      unit_price: Number(request.totalAmount)
    }],
    external_reference: String(request.id),
    payer: { email: payer.email },
    metadata: { request_id: String(request.id), payment_method: paymentMethod },
    notification_url: `${config.integrations.publicApiUrl}/api/webhooks/payments/mercado-pago`,
    back_urls: {
      success: `${config.integrations.publicWebUrl}/#payments`,
      pending: `${config.integrations.publicWebUrl}/#payments`,
      failure: `${config.integrations.publicWebUrl}/#payments`
    },
    auto_return: 'approved'
  };
  const data = await providerFetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.integrations.mercadoPago.accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': `request-${request.id}`
    },
    body: JSON.stringify(body)
  }, 'Mercado Pago');
  return { provider: 'MERCADO_PAGO', externalId: data.id, externalStatus: 'created', checkoutUrl: data.init_point || data.sandbox_init_point, payload: { preference_id: data.id } };
}

export async function createMercadoPagoPixPayment({ request, payer }) {
  assertPaymentProviderReady('MERCADO_PAGO');
  const transactionAmount = Number(Number(request.totalAmount).toFixed(2));
  if (!Number.isFinite(transactionAmount) || transactionAmount <= 0) {
    throw gatewayError('O valor do pagamento PIX é inválido.', 400);
  }
  if (!payer?.email) {
    throw gatewayError('O e-mail do pagador é obrigatório para gerar o PIX.', 400);
  }

  const data = await providerFetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.integrations.mercadoPago.accessToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': `pix-request-${request.id}`
    },
    body: JSON.stringify({
      transaction_amount: transactionAmount,
      description: request.serviceTitle || `Serviço #${request.id}`,
      payment_method_id: 'pix',
      external_reference: String(request.id),
      payer: { email: payer.email },
      metadata: { request_id: String(request.id) },
      notification_url: `${config.integrations.publicApiUrl}/api/webhooks/payments/mercado-pago`
    })
  }, 'Mercado Pago');

  const transactionData = data.point_of_interaction?.transaction_data;
  if (!data.id || !transactionData?.qr_code || !transactionData?.qr_code_base64) {
    throw gatewayError('O Mercado Pago não retornou os dados completos do QR Code PIX. Verifique a cobrança no painel do provedor antes de tentar novamente.');
  }

  return {
    provider: 'MERCADO_PAGO',
    externalId: String(data.id),
    externalStatus: data.status || 'pending',
    pixPayload: transactionData.qr_code,
    pixQrBase64: transactionData.qr_code_base64,
    payload: {
      payment_id: String(data.id),
      payment_method_id: data.payment_method_id || 'pix',
      status: data.status || 'pending',
      qr_code_base64: transactionData.qr_code_base64
    }
  };
}

async function createStripeCheckout({ request, payer, paymentMethod }) {
  const body = new URLSearchParams();
  body.set('mode', 'payment');
  body.set('client_reference_id', String(request.id));
  body.set('customer_email', payer.email);
  body.set('success_url', `${config.integrations.publicWebUrl}/#payments`);
  body.set('cancel_url', `${config.integrations.publicWebUrl}/#payments`);
  body.set('locale', 'pt-BR');
  body.set('line_items[0][price_data][currency]', 'brl');
  body.set('line_items[0][price_data][product_data][name]', request.serviceTitle || `Serviço #${request.id}`);
  body.set('line_items[0][price_data][unit_amount]', String(Math.round(Number(request.totalAmount) * 100)));
  body.set('line_items[0][quantity]', '1');
  body.set('metadata[request_id]', String(request.id));
  body.set('metadata[payment_method]', paymentMethod);
  body.set('payment_intent_data[metadata][request_id]', String(request.id));
  const data = await providerFetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.integrations.stripe.secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': `request-${request.id}`
    },
    body
  }, 'Stripe');
  return { provider: 'STRIPE', externalId: data.id, externalStatus: data.status || 'open', checkoutUrl: data.url, payload: { session_id: data.id } };
}

export async function createHostedCheckout(providerValue, context) {
  const provider = assertPaymentProviderReady(providerValue);
  if (provider === 'MERCADO_PAGO') return createMercadoPagoCheckout(context);
  if (provider === 'STRIPE') return createStripeCheckout(context);
  throw gatewayError('O modo demonstração não utiliza checkout externo.', 400);
}

export function verifyStripeSignature(rawBody, signatureHeader, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  const parts = parseSignatureParts(signatureHeader);
  const timestamp = Number(parts.t?.[0]);
  if (!timestamp || Math.abs(nowSeconds - timestamp) > 300) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  return (parts.v1 || []).some((signature) => secureEqual(signature, expected));
}

export function verifyMercadoPagoSignature({ dataId, requestId, signatureHeader, secret }) {
  const parts = parseSignatureParts(signatureHeader);
  const timestamp = parts.ts?.[0];
  const received = parts.v1?.[0];
  if (!timestamp || !received) return false;
  const manifest = `${dataId ? `id:${String(dataId).toLowerCase()};` : ''}${requestId ? `request-id:${requestId};` : ''}ts:${timestamp};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return secureEqual(received, expected);
}

export async function fetchMercadoPagoPayment(paymentId) {
  return providerFetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${config.integrations.mercadoPago.accessToken}` }
  }, 'Mercado Pago');
}

export function normalizeExternalPaymentStatus(providerValue, data = {}) {
  const provider = normalizePaymentProvider(providerValue);
  if (provider === 'MERCADO_PAGO') {
    return { paid: data.status === 'approved', status: data.status || 'unknown', externalId: data.id ? String(data.id) : null };
  }
  if (provider === 'STRIPE') {
    return { paid: data.payment_status === 'paid', status: data.payment_status || data.status || 'unknown', externalId: data.id || null };
  }
  return { paid: false, status: 'unsupported', externalId: null };
}

export async function fetchExternalPaymentStatus({ provider: providerValue, externalId, requestId }) {
  const provider = normalizePaymentProvider(providerValue);
  if (provider === 'MERCADO_PAGO') {
    const url = new URL('https://api.mercadopago.com/v1/payments/search');
    url.searchParams.set('external_reference', String(requestId));
    url.searchParams.set('sort', 'date_created');
    url.searchParams.set('criteria', 'desc');
    url.searchParams.set('limit', '1');
    const data = await providerFetch(url, { headers: { Authorization: `Bearer ${config.integrations.mercadoPago.accessToken}` } }, 'Mercado Pago');
    const payment = data.results?.[0];
    const payload = payment ? {
      id: payment.id,
      status: payment.status,
      status_detail: payment.status_detail,
      external_reference: payment.external_reference,
      payment_method_id: payment.payment_method_id,
      transaction_amount: payment.transaction_amount,
      date_approved: payment.date_approved
    } : null;
    return payment ? { ...normalizeExternalPaymentStatus(provider, payment), payload } : { paid: false, status: 'not_found', externalId, payload: null };
  }
  if (provider === 'STRIPE') {
    if (!externalId) throw gatewayError('A sessão Stripe não possui referência externa para consulta.', 409);
    const data = await providerFetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(externalId)}`, {
      headers: { Authorization: `Bearer ${config.integrations.stripe.secretKey}` }
    }, 'Stripe');
    return {
      ...normalizeExternalPaymentStatus(provider, data),
      payload: {
        id: data.id,
        status: data.status,
        payment_status: data.payment_status,
        payment_intent: data.payment_intent,
        client_reference_id: data.client_reference_id
      }
    };
  }
  return { paid: false, status: 'unsupported', externalId, payload: null };
}

export async function refundExternalPayment({ provider: providerValue, externalId, providerPayload, requestId }) {
  const provider = normalizePaymentProvider(providerValue);
  if (provider === 'DEMO') return { status: 'refunded', provider: 'DEMO' };
  if (provider === 'MERCADO_PAGO') {
    if (!externalId || !config.integrations.mercadoPago.accessToken) {
      throw gatewayError('O pagamento do Mercado Pago não possui referência ou credencial para estorno.', 409);
    }
    const data = await providerFetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(externalId)}/refunds`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.integrations.mercadoPago.accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `refund-request-${requestId}`
      },
      body: '{}'
    }, 'Mercado Pago');
    return { status: data.status || 'refunded', provider, refundId: data.id };
  }
  if (provider === 'STRIPE') {
    if (!config.integrations.stripe.secretKey) throw gatewayError('A credencial da Stripe não está configurada para estorno.', 409);
    let parsedPayload = providerPayload;
    if (typeof parsedPayload === 'string') {
      try { parsedPayload = JSON.parse(parsedPayload); } catch { parsedPayload = {}; }
    }
    const paymentIntent = parsedPayload?.payment_intent;
    if (!paymentIntent) throw gatewayError('O pagamento Stripe não possui PaymentIntent para estorno.', 409);
    const body = new URLSearchParams({ payment_intent: paymentIntent, reason: 'requested_by_customer' });
    const data = await providerFetch('https://api.stripe.com/v1/refunds', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.integrations.stripe.secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': `refund-request-${requestId}`
      },
      body
    }, 'Stripe');
    return { status: data.status || 'pending', provider, refundId: data.id };
  }
  throw gatewayError('Provedor de pagamento sem suporte a estorno.', 409);
}
