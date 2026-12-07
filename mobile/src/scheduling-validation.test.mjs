import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeScheduledAt } from './scheduling-validation.mjs';

test('normalizes valid scheduled date and time formats', () => {
  assert.equal(normalizeScheduledAt('2026-09-10 14:00'), '2026-09-10 14:00');
  assert.equal(normalizeScheduledAt('2026-09-10T14:00'), '2026-09-10 14:00');
  assert.equal(normalizeScheduledAt(''), '');
});

test('rejects malformed or impossible scheduled dates and times', () => {
  assert.equal(normalizeScheduledAt('2026-02-31 14:00'), null);
  assert.equal(normalizeScheduledAt('2026-09-10 24:00'), null);
  assert.equal(normalizeScheduledAt('10/09/2026 14:00'), null);
});
