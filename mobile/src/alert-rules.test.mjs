import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMobileAlerts } from './alert-rules.mjs';

const now = new Date('2026-10-28T12:00:00Z').getTime();

test('calcula pendências do cliente usando agenda e pagamentos', () => {
  const rows = buildMobileAlerts({ requests: [{ status: 'SOLICITADO', payment_status: 'PENDENTE', scheduled_at: '2026-10-27T10:00:00Z' }] }, 'CLIENTE', now);
  assert.deepEqual(rows.map((row) => row[1]), [1, 1, 1]);
});

test('calcula prioridades administrativas sem misturar perfis completos', () => {
  const rows = buildMobileAlerts({ users: [{ phone: '', city: 'São Paulo', state: 'SP' }], withdrawals: [{ status: 'PROCESSANDO' }] }, 'ADMIN', now);
  assert.equal(rows.find(([area]) => area === 'Usuários')[1], 1);
  assert.equal(rows.find(([area]) => area === 'Saques')[1], 1);
});
