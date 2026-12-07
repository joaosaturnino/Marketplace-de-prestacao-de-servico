import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCategoryInput } from './category-validation.js';

test('normaliza categoria antes de salvar', () => {
  assert.deepEqual(validateCategoryInput({ name: '  Elétrica  ', description: '  Instalações  ', serviceFeeRate: '7.5' }), {
    error: null,
    value: { name: 'Elétrica', description: 'Instalações', serviceFeeRate: 7.5 }
  });
  assert.equal(validateCategoryInput({ name: 'Categoria', description: '' }).error, 'Informe uma taxa entre 0 e 100%.');
  assert.deepEqual(validateCategoryInput({ name: 'Categoria', description: '', serviceFeeRate: 0 }), {
    error: null,
    value: { name: 'Categoria', description: null, serviceFeeRate: 0 }
  });
});

test('rejeita categoria sem nome, valores acima do limite do banco ou taxa inválida', () => {
  assert.equal(validateCategoryInput({ name: ' ' }).error, 'Nome da categoria é obrigatório.');
  assert.equal(validateCategoryInput({ name: 'x'.repeat(91) }).error, 'Nome da categoria deve ter no máximo 90 caracteres.');
  assert.equal(validateCategoryInput({ name: 'Válida', description: 'x'.repeat(256) }).error, 'Descrição deve ter no máximo 255 caracteres.');
  assert.equal(validateCategoryInput({ name: 'Válida', serviceFeeRate: '' }, { partial: true }).error, null);
  assert.equal(validateCategoryInput({ name: 'Válida', description: '' }).error, 'Informe uma taxa entre 0 e 100%.');
  assert.equal(validateCategoryInput({ name: 'Válida', serviceFeeRate: 100.01 }).error, 'Informe uma taxa entre 0 e 100%.');
});

test('aceita atualização parcial e transforma descrição vazia em nulo', () => {
  assert.deepEqual(validateCategoryInput({ description: ' ' }, { partial: true }), { error: null, value: { description: null } });
  assert.deepEqual(validateCategoryInput({ serviceFeeRate: '' }, { partial: true }), { error: null, value: { serviceFeeRate: null } });
  assert.equal(validateCategoryInput({}, { partial: true }).error, 'Informe ao menos um campo para atualizar.');
});
