import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWithdrawalAmount } from './payout-validation.mjs';

test('interpreta valores de saque com separador decimal brasileiro', () => {
  assert.equal(parseWithdrawalAmount('125,50'), 125.5);
});

test('rejeita valores de saque vazios, inválidos ou não positivos', () => {
  assert.equal(parseWithdrawalAmount(''), null);
  assert.equal(parseWithdrawalAmount('abc'), null);
  assert.equal(parseWithdrawalAmount('0'), null);
  assert.equal(parseWithdrawalAmount('-10'), null);
});
