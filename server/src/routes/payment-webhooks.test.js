import assert from 'node:assert/strict';
import test from 'node:test';
import { reservePaymentWebhookEvent } from './payment-webhooks.js';

test('reserves a new webhook once and only retries a previously failed event', async () => {
  const newEvent = [];
  assert.equal(await reservePaymentWebhookEvent({
    provider: 'STRIPE',
    eventId: 'evt_new',
    eventType: 'payment_intent.succeeded',
    payloadHash: 'hash',
    queryFn: async (...args) => { newEvent.push(args); return { affectedRows: 1 }; }
  }), true);
  assert.equal(newEvent.length, 1);

  const duplicate = [];
  assert.equal(await reservePaymentWebhookEvent({
    provider: 'STRIPE',
    eventId: 'evt_done',
    payloadHash: 'hash',
    queryFn: async (...args) => {
      duplicate.push(args);
      return duplicate.length === 1 ? { affectedRows: 0 } : { affectedRows: 0 };
    }
  }), false);
  assert.equal(duplicate.length, 2);

  const retry = [];
  assert.equal(await reservePaymentWebhookEvent({
    provider: 'MERCADO_PAGO',
    eventId: 'event_retry',
    payloadHash: 'hash',
    queryFn: async (...args) => {
      retry.push(args);
      return retry.length === 1 ? { affectedRows: 0 } : { affectedRows: 1 };
    }
  }), true);
  assert.equal(retry.length, 2);
  assert.match(retry[1][0], /status = 'FALHOU'/);
});
