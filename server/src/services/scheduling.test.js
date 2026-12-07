import assert from 'node:assert/strict';
import test from 'node:test';
import { checkScheduleAvailability, validateAvailabilityBlockInput, validateScheduledAt, validateWeeklyAvailability } from './scheduling.js';

test('rejects missing and invalid schedule values', () => {
  assert.equal(validateScheduledAt('').ok, false);
  assert.equal(validateScheduledAt('not-a-date').ok, false);
  assert.equal(validateScheduledAt('2026-02-31T14:00').ok, false);
  assert.equal(validateScheduledAt('2026-10-18T24:00').ok, false);
});

test('requires at least thirty minutes of notice', () => {
  const now = new Date('2026-10-18T10:00:00.000Z');
  assert.equal(validateScheduledAt('2026-10-18T10:20:00.000Z', now).ok, false);
  assert.equal(validateScheduledAt('2026-10-18T10:30:00.000Z', now).ok, true);
  const localNow = new Date(2026, 9, 18, 10, 0);
  assert.equal(validateScheduledAt('2026-10-18 10:30', localNow).ok, true);
});

test('validates provider date-time blocks and normalizes their values', () => {
  const now = new Date(2026, 9, 18, 9, 0);
  assert.deepEqual(validateAvailabilityBlockInput({
    startsAt: '2026-10-18T10:00',
    endsAt: '2026-10-18T12:00',
    reason: '  Compromisso pessoal  '
  }, now), {
    ok: true,
    value: {
      startsAt: '2026-10-18 10:00:00',
      endsAt: '2026-10-18 12:00:00',
      reason: 'Compromisso pessoal'
    }
  });
  assert.equal(validateAvailabilityBlockInput({ startsAt: '2026-10-18T12:00', endsAt: '2026-10-18T11:00' }, now).ok, false);
  assert.equal(validateAvailabilityBlockInput({ startsAt: '2026-02-31T12:00', endsAt: '2026-03-01T12:00' }, now).ok, false);
  assert.equal(validateAvailabilityBlockInput({ startsAt: '2026-10-17T12:00', endsAt: '2026-10-18T12:00' }, now).ok, false);
});

test('rejects invalid time values when updating weekly availability', () => {
  const slots = Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    startTime: '08:00',
    endTime: '18:00',
    isActive: true
  }));
  assert.equal(validateWeeklyAvailability(slots).ok, true);
  assert.equal(validateWeeklyAvailability(slots.map((slot, weekday) => weekday === 0 ? { ...slot, startTime: '24:00' } : slot)).ok, false);
  assert.equal(validateWeeklyAvailability(slots.map((slot, weekday) => weekday === 0 ? { ...slot, endTime: '18:75' } : slot)).ok, false);
  assert.equal(validateWeeklyAvailability([null, ...slots.slice(1)]).ok, false);
  assert.equal(validateWeeklyAvailability(slots.map((slot, weekday) => weekday === 0 ? { ...slot, isActive: 'false' } : slot)).ok, false);
});

test('rejects a service interval that overlaps a provider block', async () => {
  const scheduledAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const statements = [];
  const connection = {
    async execute(statement) {
      statements.push(statement);
      if (statement.includes('FROM users')) return [[{ id: 7 }]];
      if (statement.includes('provider_availability_blocks')) return [[{ id: 3 }]];
      return [[]];
    }
  };
  const result = await checkScheduleAvailability(connection, {
    providerId: 7,
    scheduledAt,
    durationMinutes: 60
  });

  assert.equal(result.ok, false);
  assert.match(result.message, /bloqueou esse horário/);
  assert.match(statements[0], /FOR UPDATE/);
  assert.equal(statements.length, 2);
});
