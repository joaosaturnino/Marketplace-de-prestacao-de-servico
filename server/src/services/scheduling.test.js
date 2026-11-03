import assert from 'node:assert/strict';
import test from 'node:test';
import { validateScheduledAt } from './scheduling.js';

test('rejects missing and invalid schedule values', () => {
  assert.equal(validateScheduledAt('').ok, false);
  assert.equal(validateScheduledAt('not-a-date').ok, false);
});

test('requires at least thirty minutes of notice', () => {
  const now = new Date('2026-10-18T10:00:00.000Z');
  assert.equal(validateScheduledAt('2026-10-18T10:20:00.000Z', now).ok, false);
  assert.equal(validateScheduledAt('2026-10-18T10:30:00.000Z', now).ok, true);
});
