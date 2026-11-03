import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAuditMetadata, getRequestIp, getUserAgent } from './audit.js';

test('correlaciona metadados de auditoria com a requisição', () => {
  const metadata = { planId: 12, requestId: 'externo' };
  assert.deepEqual(buildAuditMetadata(metadata, 'req-interno'), { planId: 12, requestId: 'req-interno' });
  assert.deepEqual(metadata, { planId: 12, requestId: 'externo' });
});

test('limita IP e agente registrados na auditoria', () => {
  const req = {
    headers: { 'x-forwarded-for': `10.0.0.1, ${'x'.repeat(100)}`, 'user-agent': 'a'.repeat(300) },
    ip: '127.0.0.1'
  };
  assert.equal(getRequestIp(req), '10.0.0.1');
  assert.equal(getUserAgent(req).length, 255);
});
