import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequestId, messageWithRequestReference } from './requestId.js';

test('gera identificador compatível com a API', () => {
  assert.match(createRequestId(), /^[A-Za-z0-9._:-]{1,64}$/);
});

test('mostra referência somente em falhas internas', () => {
  assert.equal(messageWithRequestReference('Campo inválido.', 400, 'req-1'), 'Campo inválido.');
  assert.equal(messageWithRequestReference('Erro interno.', 500, 'req-1'), 'Erro interno. Referência: req-1.');
  assert.equal(messageWithRequestReference('Erro interno. Referência: req-1.', 503, 'req-1'), 'Erro interno. Referência: req-1.');
});
