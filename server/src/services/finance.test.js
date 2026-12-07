import assert from 'node:assert/strict';
import test from 'node:test';
import { settleRequestPayment } from './finance.js';

function fakeConnection(paymentStatus = 'PENDENTE', paymentProvider = 'STRIPE') {
  const statements = [];
  return {
    statements,
    async execute(statement) {
      statements.push(statement);
      if (statement.includes('FROM service_requests sr')) {
        return [[{
          id: 700,
          provider_id: 23,
          total_amount: 180,
          platform_fee: 18,
          provider_amount: 162,
          payment_status: paymentStatus,
          payment_provider: paymentProvider
        }]];
      }
      if (statement.includes('SELECT id FROM financial_transactions')) return [[]];
      return [{ affectedRows: 1 }];
    }
  };
}

test('settles a payment once and records platform entries only on first confirmation', async () => {
  const connection = fakeConnection();
  const first = await settleRequestPayment(connection, {
    requestId: 700,
    provider: 'STRIPE',
    externalStatus: 'paid',
    providerPayload: { event_id: 'evt-1' }
  });
  const recordedEntries = connection.statements.filter((statement) => statement.includes('INSERT INTO financial_transactions'));

  assert.equal(first.settled, true);
  assert.equal(recordedEntries.length, 1);
  assert.deepEqual(await settleRequestPayment(fakeConnection('PAGO'), { requestId: 700, provider: 'STRIPE' }), {
    found: true,
    settled: false,
    request: {
      id: 700,
      provider_id: 23,
      total_amount: 180,
      platform_fee: 18,
      provider_amount: 162,
      payment_status: 'PAGO',
      payment_provider: 'STRIPE'
    }
  });
});

test('does not settle refunded payments or accept a mismatched provider', async () => {
  const refunded = fakeConnection('ESTORNADO');
  assert.deepEqual(await settleRequestPayment(refunded, { requestId: 700, provider: 'STRIPE' }), {
    found: true,
    settled: false,
    reason: 'refunded'
  });
  assert.equal(refunded.statements.length, 1);

  await assert.rejects(
    settleRequestPayment(fakeConnection('PENDENTE', 'MERCADO_PAGO'), { requestId: 700, provider: 'STRIPE' }),
    /não corresponde/
  );
});
