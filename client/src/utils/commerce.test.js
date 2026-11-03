import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFeeStatus, formatPaymentMethod, isBoletoOverdue, sortBoletosByPriority } from './commerce.js';

const referenceNow = new Date('2026-10-28T12:00:00').getTime();

test('identifica boleto vencido somente quando continua pendente', () => {
  assert.equal(isBoletoOverdue({ status: 'PENDENTE', due_date: '2026-10-27' }, referenceNow), true);
  assert.equal(isBoletoOverdue({ status: 'PAGO', due_date: '2026-10-27' }, referenceNow), false);
  assert.equal(isBoletoOverdue({ status: 'PENDENTE', due_date: '2026-10-28' }, referenceNow), false);
});

test('prioriza boletos vencidos e depois os pendentes mais próximos', () => {
  const rows = [
    { id: 1, boletoStatus: 'PAGO', due_date: '2026-10-20' },
    { id: 2, boletoStatus: 'PENDENTE', due_date: '2026-11-10' },
    { id: 3, boletoStatus: 'PENDENTE', due_date: '2026-10-20' },
    { id: 4, boletoStatus: 'PENDENTE', due_date: '2026-11-01' }
  ];

  rows.sort((a, b) => sortBoletosByPriority(a, b, referenceNow));
  assert.deepEqual(rows.map((row) => row.id), [3, 4, 2, 1]);
});

test('formata formas de pagamento conhecidas e preserva valores futuros', () => {
  assert.equal(formatPaymentMethod('CARTAO_CREDITO'), 'Cartão de crédito');
  assert.equal(formatPaymentMethod('NOVO_METODO'), 'NOVO_METODO');
  assert.equal(formatPaymentMethod(), '-');
});

test('apresenta o estado financeiro da taxa de forma legível', () => {
  assert.equal(formatFeeStatus('NAO_APLICA'), 'Não aplica');
  assert.equal(formatFeeStatus('DESCONTADA'), 'Descontada');
});
