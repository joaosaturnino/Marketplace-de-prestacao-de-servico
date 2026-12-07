import assert from 'node:assert/strict';
import test from 'node:test';
import { filterRowsByDateRange, getAdminDateRangePreset } from '../features/admin/admin-report-utils.js';

test('filters dated report rows inclusively and preserves all rows without a range', () => {
  const rows = [
    { id: 1, created_at: '2026-03-01T10:00:00.000Z' },
    { id: 2, created_at: '2026-03-15 12:00:00' },
    { id: 3, created_at: '2026-04-01T00:00:00.000Z' },
    { id: 4 }
  ];

  assert.deepEqual(filterRowsByDateRange(rows, { startDate: '2026-03-01', endDate: '2026-03-15' }), rows.slice(0, 2));
  assert.deepEqual(filterRowsByDateRange(rows, { startDate: '2026-04-01' }), [rows[2]]);
  assert.equal(filterRowsByDateRange(rows).length, rows.length);
});

test('creates quick admin date ranges across month boundaries', () => {
  const now = new Date(2026, 0, 3, 12);

  assert.deepEqual(getAdminDateRangePreset('today', now), {
    startDate: '2026-01-03',
    endDate: '2026-01-03'
  });
  assert.deepEqual(getAdminDateRangePreset('last7Days', now), {
    startDate: '2025-12-28',
    endDate: '2026-01-03'
  });
  assert.deepEqual(getAdminDateRangePreset('thisMonth', now), {
    startDate: '2026-01-01',
    endDate: '2026-01-03'
  });
});

test('rejects unknown admin date range presets', () => {
  assert.throws(() => getAdminDateRangePreset('allTime'), RangeError);
});
