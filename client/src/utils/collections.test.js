import assert from 'node:assert/strict';
import test from 'node:test';
import { uniqueById } from './collections.js';

test('remove duplicidades preservando a versão mais recente de cada registro', () => {
  const rows = uniqueById([{ id: 1, value: 'antigo' }, { id: 2, value: 'único' }, { id: 1, value: 'novo' }]);
  assert.deepEqual(rows, [{ id: 1, value: 'novo' }, { id: 2, value: 'único' }]);
});
