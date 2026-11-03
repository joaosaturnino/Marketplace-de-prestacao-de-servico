import assert from 'node:assert/strict';
import test from 'node:test';
import { brl, labelStatus, payLabel, valueOr, when } from './formatters.mjs';

test('formata valores e estados do aplicativo em português', () => {
  assert.match(brl(1250.5), /1\.250,50/);
  assert.equal(labelStatus('EM_ANDAMENTO'), 'Em andamento');
  assert.equal(payLabel('CONTA_BANCARIA'), 'Conta bancária');
});

test('preserva valores desconhecidos e trata dados ausentes', () => {
  assert.equal(labelStatus('NOVO_STATUS'), 'NOVO_STATUS');
  assert.equal(valueOr('', 'Padrão'), 'Padrão');
  assert.equal(when('data-inválida'), 'data-inválida');
});
