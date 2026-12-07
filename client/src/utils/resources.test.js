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

test('avisa com clareza e gentileza quando a API não está disponível', () => {
  const message = buildPartialLoadMessage([
    { label: 'solicitações', error: { status: 0 } }
  ]);

  assert.equal(
    message,
    'Algumas informações (solicitações) não puderam ser atualizadas agora. Estamos com dificuldade para acessar o sistema; tente novamente em alguns instantes.'
  );
});
