import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { config } from '../config.js';
import { createMercadoPagoPixPayment, normalizeExternalPaymentStatus, normalizePaymentProvider, refundExternalPayment, verifyMercadoPagoSignature, verifyStripeSignature } from './payment-gateways.js';

test('normaliza provedores de pagamento desconhecidos para demonstração', () => {
  assert.equal(normalizePaymentProvider('stripe'), 'STRIPE');
  assert.equal(normalizePaymentProvider('outro'), 'DEMO');
});

test('valida assinatura Stripe com tolerância temporal', () => {
  const body = '{"id":"evt_123"}';
  const timestamp = 2_000_000_000;
  const secret = 'whsec_teste';
  const digest = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=${digest}`, secret, timestamp + 30), true);
  assert.equal(verifyStripeSignature(body, `t=${timestamp},v1=${digest}`, secret, timestamp + 301), false);
});

test('valida manifesto assinado do Mercado Pago', () => {
  const secret = 'segredo';
  const manifest = 'id:abc123;request-id:req-1;ts:1700000000;';
  const digest = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  assert.equal(verifyMercadoPagoSignature({ dataId: 'ABC123', requestId: 'req-1', signatureHeader: `ts=1700000000,v1=${digest}`, secret }), true);
});

test('estorno demonstrativo é idempotente e não chama serviço externo', async () => {
  assert.deepEqual(await refundExternalPayment({ provider: 'DEMO', requestId: 10 }), { status: 'refunded', provider: 'DEMO' });
});

test('cria cobrança PIX Mercado Pago com valor exato, idempotência e QR Code real', async () => {
  const previous = { ...config.integrations.mercadoPago };
  const previousPublicApiUrl = config.integrations.publicApiUrl;
  const originalFetch = globalThis.fetch;
  config.integrations.mercadoPago.accessToken = 'token_teste';
  config.integrations.mercadoPago.webhookSecret = 'segredo_teste';
  config.integrations.publicApiUrl = 'https://api.exemplo.test';
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), 'https://api.mercadopago.com/v1/payments');
    assert.equal(options.headers.Authorization, 'Bearer token_teste');
    assert.equal(options.headers['X-Idempotency-Key'], 'pix-request-42');
    const body = JSON.parse(options.body);
    assert.equal(body.transaction_amount, 123.45);
    assert.equal(body.payment_method_id, 'pix');
    assert.equal(body.external_reference, '42');
    assert.equal(body.payer.email, 'cliente@exemplo.test');
    assert.equal(body.notification_url, 'https://api.exemplo.test/api/webhooks/payments/mercado-pago');
    return {
      ok: true,
      status: 201,
      text: async () => JSON.stringify({
        id: 987,
        status: 'pending',
        payment_method_id: 'pix',
        point_of_interaction: {
          transaction_data: {
            qr_code: '000201-pix-pagavel',
            qr_code_base64: 'aW1hZ2VtLXFx'
          }
        }
      })
    };
  };

  try {
    const payment = await createMercadoPagoPixPayment({
      request: { id: 42, totalAmount: 123.45, serviceTitle: 'Limpeza residencial' },
      payer: { email: 'cliente@exemplo.test' }
    });
    assert.deepEqual(payment, {
      provider: 'MERCADO_PAGO',
      externalId: '987',
      externalStatus: 'pending',
      pixPayload: '000201-pix-pagavel',
      pixQrBase64: 'aW1hZ2VtLXFx',
      payload: {
        payment_id: '987',
        payment_method_id: 'pix',
        status: 'pending',
        qr_code_base64: 'aW1hZ2VtLXFx'
      }
    });
  } finally {
    globalThis.fetch = originalFetch;
    Object.assign(config.integrations.mercadoPago, previous);
    config.integrations.publicApiUrl = previousPublicApiUrl;
  }
});

test('não considera PIX criado quando o Mercado Pago não retorna QR válido', async () => {
  const previous = { ...config.integrations.mercadoPago };
  const previousPublicApiUrl = config.integrations.publicApiUrl;
  const originalFetch = globalThis.fetch;
  config.integrations.mercadoPago.accessToken = 'token_teste';
  config.integrations.mercadoPago.webhookSecret = 'segredo_teste';
  config.integrations.publicApiUrl = 'https://api.exemplo.test';
  globalThis.fetch = async () => ({
    ok: true,
    status: 201,
    text: async () => JSON.stringify({ id: 987, status: 'pending' })
  });

  try {
    await assert.rejects(
      createMercadoPagoPixPayment({
        request: { id: 42, totalAmount: 123.45 },
        payer: { email: 'cliente@exemplo.test' }
      }),
      /não retornou os dados completos do QR Code PIX/
    );
  } finally {
    globalThis.fetch = originalFetch;
    Object.assign(config.integrations.mercadoPago, previous);
    config.integrations.publicApiUrl = previousPublicApiUrl;
  }
});

test('normaliza confirmações externas sem confiar apenas no status genérico', () => {
  assert.deepEqual(normalizeExternalPaymentStatus('MERCADO_PAGO', { id: 12, status: 'approved' }), { paid: true, status: 'approved', externalId: '12' });
  assert.deepEqual(normalizeExternalPaymentStatus('STRIPE', { id: 'cs_1', status: 'complete', payment_status: 'unpaid' }), { paid: false, status: 'unpaid', externalId: 'cs_1' });
});
