import assert from 'node:assert/strict';
import test from 'node:test';
import { assertProductionDatabaseSummary } from './production-safety.js';

test('aceita produção sem demos e com administrador ativo', () => {
  assert.doesNotThrow(() => assertProductionDatabaseSummary({ activeDemoAccounts: 0, activeAdmins: 1 }));
});

test('bloqueia contas demonstrativas ativas em produção', () => {
  assert.throws(
    () => assertProductionDatabaseSummary({ activeDemoAccounts: 1, activeAdmins: 2 }),
    /contas demonstrativas ativas/
  );
});

test('bloqueia produção sem administrador ativo', () => {
  assert.throws(
    () => assertProductionDatabaseSummary({ activeDemoAccounts: 0, activeAdmins: 0 }),
    /administrador ativo/
  );
});
