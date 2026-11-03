import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateServiceAmounts, resolveServiceFeeRate } from './fees.js';

test('prioriza a taxa específica do serviço', () => {
  assert.equal(resolveServiceFeeRate(7.5, 18.5, 10), 7.5);
  assert.deepEqual(calculateServiceAmounts(200, 7.5, 18.5, 10), {
    totalAmount: 200,
    serviceFeeRate: 7.5,
    platformFee: 15,
    providerAmount: 185
  });
});

test('usa a taxa do prestador e depois a do plano como fallback', () => {
  assert.equal(resolveServiceFeeRate(null, 18.5, 9.75), 18.5);
  assert.equal(resolveServiceFeeRate(null, null, 9.75), 9.75);
  assert.equal(calculateServiceAmounts(100, null, null, 9.75).platformFee, 9.75);
});

test('usa 12% como padrão e aceita taxa personalizada zero', () => {
  assert.equal(resolveServiceFeeRate(null, null, null), 12);
  assert.equal(resolveServiceFeeRate(0, 20, 30), 0);
});

