import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequestId, messageWithRequestReference } from './requestId.mjs';

test('gera identificador de correlação válido no mobile', () => {
  assert.match(createRequestId(), /^[A-Za-z0-9._:-]{1,64}$/);
});

test('adiciona referência apenas a falhas internas no mobile', () => {
  assert.equal(messageWithRequestReference('Não autorizado.', 401, 'req-2'), 'Não autorizado.');
  assert.equal(messageWithRequestReference('Erro interno.', 500, 'req-2'), 'Erro interno. Referência: req-2.');
});
