import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateServiceAmounts, resolveServiceFeeRate } from './fees.js';

test('prioriza a taxa específica do serviço', () => {
  assert.equal(resolveServiceFeeRate(7.5, 18.5), 7.5);
  assert.deepEqual(calculateServiceAmounts(200, 7.5, 18.5), {
    totalAmount: 200,
    serviceFeeRate: 7.5,
    platformFee: 15,
    providerAmount: 185
  });
});

test('usa a taxa do prestador quando o serviço não tem taxa própria', () => {
  assert.equal(resolveServiceFeeRate(null, 18.5), 18.5);
  assert.equal(calculateServiceAmounts(100, null, 18.5).platformFee, 18.5);
});

test('usa 12% como padrão e aceita taxa personalizada zero', () => {
  assert.equal(resolveServiceFeeRate(null, null), 12);
  assert.equal(resolveServiceFeeRate(0, 20), 0);
});

test('usa a taxa padrão configurada quando não há taxas específicas', () => {
  assert.equal(resolveServiceFeeRate(null, null, 8.5), 8.5);
  assert.equal(resolveServiceFeeRate(null, 18.5, 8.5), 18.5);
  assert.equal(resolveServiceFeeRate(7.5, 18.5, 8.5), 7.5);
  assert.equal(calculateServiceAmounts(200, null, null, 8.5).platformFee, 17);
  assert.equal(resolveServiceFeeRate(null, null, 'inválida'), 12);
});

test('prioriza a taxa específica do serviço, depois a da categoria e a do prestador', () => {
  assert.equal(resolveServiceFeeRate(7.5, 18.5, 12, 9.25), 7.5);
  assert.equal(resolveServiceFeeRate(null, 18.5, 12, 9.25), 9.25);
  assert.deepEqual(calculateServiceAmounts(200, null, 18.5, 12, 9.25), {
    totalAmount: 200,
    serviceFeeRate: 9.25,
    platformFee: 18.5,
    providerAmount: 181.5
  });
});

