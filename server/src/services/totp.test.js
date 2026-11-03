import assert from 'node:assert/strict';
import test from 'node:test';
import { decryptTotpSecret, encryptTotpSecret, generateTotpCode, generateTotpSecret, verifyTotp } from './totp.js';

test('generates and validates a six digit TOTP code', () => {
  const secret = generateTotpSecret();
  const now = Date.UTC(2026, 9, 18, 12, 0, 0);
  const code = generateTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotp(secret, code, now), true);
  assert.equal(verifyTotp(secret, '000000', now), code === '000000');
});

test('encrypts secrets at rest', () => {
  const secret = generateTotpSecret();
  const encrypted = encryptTotpSecret(secret);
  assert.notEqual(encrypted, secret);
  assert.equal(decryptTotpSecret(encrypted), secret);
});
