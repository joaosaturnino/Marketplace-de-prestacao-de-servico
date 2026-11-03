import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCategoryInput } from './category-validation.js';

test('normaliza categoria antes de salvar', () => {
  assert.deepEqual(validateCategoryInput({ name: '  Elétrica  ', description: '  Instalações  ' }), {
    error: null,
    value: { name: 'Elétrica', description: 'Instalações' }
  });
});

test('rejeita categoria sem nome ou acima do limite do banco', () => {
  assert.equal(validateCategoryInput({ name: ' ' }).error, 'Nome da categoria é obrigatório.');
  assert.equal(validateCategoryInput({ name: 'x'.repeat(91) }).error, 'Nome da categoria deve ter no máximo 90 caracteres.');
  assert.equal(validateCategoryInput({ name: 'Válida', description: 'x'.repeat(256) }).error, 'Descrição deve ter no máximo 255 caracteres.');
});

test('aceita atualização parcial e transforma descrição vazia em nulo', () => {
  assert.deepEqual(validateCategoryInput({ description: ' ' }, { partial: true }), { error: null, value: { description: null } });
  assert.equal(validateCategoryInput({}, { partial: true }).error, 'Informe ao menos um campo para atualizar.');
});
