import assert from 'node:assert/strict';
import test from 'node:test';
import { touchSession } from './sessions.js';

test('mantém válida uma sessão ativa quando last_seen_at não mudou no banco', async () => {
  const statements = [];
  const runQuery = async (sql) => {
    statements.push(sql);
    return statements.length === 1 ? { affectedRows: 0 } : [{ id: 'session-id' }];
  };

  assert.equal(await touchSession('session-id', runQuery), true);
  assert.equal(statements.length, 2);
});

test('rejeita uma sessão ausente, revogada ou expirada sem atualização', async () => {
  const runQuery = async (sql) => sql.startsWith('UPDATE')
    ? { affectedRows: 0 }
    : [];

  assert.equal(await touchSession('session-id', runQuery), false);
});
