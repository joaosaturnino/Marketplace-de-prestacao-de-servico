import assert from 'node:assert/strict';
import test from 'node:test';
import { readJsonStorage } from './storage.js';

test('lê preferências válidas do armazenamento', () => {
  const storage = { getItem: () => '{"enabled":true}', removeItem: () => assert.fail('não deve remover') };
  assert.deepEqual(readJsonStorage('preferences', {}, storage), { enabled: true });
});

test('remove conteúdo inválido e devolve o padrão', () => {
  let removedKey = null;
  const storage = { getItem: () => '{invalid', removeItem: (key) => { removedKey = key; } };
  assert.deepEqual(readJsonStorage('preferences', { enabled: false }, storage), { enabled: false });
  assert.equal(removedKey, 'preferences');
});

test('funciona fora do navegador sem armazenamento disponível', () => {
  assert.equal(readJsonStorage('missing', 'fallback', null), 'fallback');
});
