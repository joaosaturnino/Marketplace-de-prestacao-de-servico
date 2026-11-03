import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { normalizeExternalPaymentStatus, normalizePaymentProvider, refundExternalPayment, verifyMercadoPagoSignature, verifyStripeSignature } from './payment-gateways.js';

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

test('normaliza confirmações externas sem confiar apenas no status genérico', () => {
  assert.deepEqual(normalizeExternalPaymentStatus('MERCADO_PAGO', { id: 12, status: 'approved' }), { paid: true, status: 'approved', externalId: '12' });
  assert.deepEqual(normalizeExternalPaymentStatus('STRIPE', { id: 'cs_1', status: 'complete', payment_status: 'unpaid' }), { paid: false, status: 'unpaid', externalId: 'cs_1' });
});
