import assert from 'node:assert/strict';
import test from 'node:test';
import { isLegacyTokenInvalidated } from './auth.js';

test('não rejeita sessão ativa por diferença de relógio entre app e banco', () => {
  assert.equal(isLegacyTokenInvalidated(
    { sid: 'session-id', iat: 1_767_225_600 },
    '2026-01-01T00:00:10.000Z'
  ), false);
});

test('continua invalidando tokens antigos sem sessão persistida', () => {
  assert.equal(isLegacyTokenInvalidated(
    { iat: 1_767_225_600 },
    '2026-01-01T00:00:10.000Z'
  ), true);
});

test('aceita token legado emitido após a alteração da senha', () => {
  assert.equal(isLegacyTokenInvalidated(
    { iat: 1_767_225_611 },
    '2026-01-01T00:00:10.000Z'
  ), false);
});
