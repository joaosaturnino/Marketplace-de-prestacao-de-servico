import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPartialLoadMessage, hasResource, loadResourceGroup } from './resources.js';

test('mantém recursos disponíveis quando uma requisição falha', async () => {
  const failure = Object.assign(new Error('indisponível'), { status: 500 });
  const result = await loadResourceGroup([
    { key: 'users', label: 'usuários', request: Promise.resolve([{ id: 1 }]) },
    { key: 'plans', label: 'planos', request: Promise.reject(failure) }
  ]);

  assert.deepEqual(result.data.users, [{ id: 1 }]);
  assert.equal(hasResource(result.data, 'plans'), false);
  assert.equal(result.failures[0].label, 'planos');
});

test('explica falhas de conexão sem esconder os demais dados', () => {
  const message = buildPartialLoadMessage([
    { label: 'solicitações', error: { status: 0 } }
  ]);

  assert.match(message, /solicitações/);
  assert.match(message, /API está em execução/);
});
