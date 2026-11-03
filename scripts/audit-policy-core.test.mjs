import assert from 'node:assert/strict';
import test from 'node:test';
import { advisorySources, evaluateAuditPolicy } from './audit-policy-core.mjs';

const report = {
  vulnerabilities: {
    zod: { severity: 'high', via: [{ source: 123, severity: 'high' }] },
    '@expo/cli': { severity: 'high', via: ['zod'] },
    expo: { severity: 'high', via: ['@expo/cli'] }
  }
};

test('resolve advisory pela cadeia transitiva', () => {
  assert.deepEqual([...advisorySources(report, 'expo')], [123]);
});

test('aceita somente advisory explícito e dentro da validade', () => {
  assert.deepEqual(evaluateAuditPolicy(report, { 123: { expires: '2027-01-31' } }, new Date('2026-10-28T00:00:00Z')), []);
  assert.match(evaluateAuditPolicy(report, {}, new Date('2026-10-28T00:00:00Z'))[0].reason, /não aprovado/);
  assert.match(evaluateAuditPolicy(report, { 123: { expires: '2026-01-01' } }, new Date('2026-10-28T00:00:00Z'))[0].reason, /expirada/);
});

test('nunca permite vulnerabilidade crítica', () => {
  const critical = { vulnerabilities: { pacote: { severity: 'critical', via: [{ source: 999 }] } } };
  assert.match(evaluateAuditPolicy(critical, { 999: { expires: '2099-01-01' } })[0].reason, /nunca/);
});
