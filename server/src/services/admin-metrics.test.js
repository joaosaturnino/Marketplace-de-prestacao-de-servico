import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateOperationalMetrics, parseAdminDateRange } from './admin-metrics.js';

test('validates inclusive admin date-range bounds', () => {
  assert.deepEqual(parseAdminDateRange({ startDate: '2026-02-01', endDate: '2026-02-28' }), {
    startDate: '2026-02-01',
    endDate: '2026-02-28'
  });
  assert.deepEqual(parseAdminDateRange({ startDate: '2026-02-01' }), {
    startDate: '2026-02-01',
    endDate: ''
  });
  assert.throws(() => parseAdminDateRange({ startDate: '2026-02-30' }), { statusCode: 400, expose: true });
  assert.throws(() => parseAdminDateRange({ startDate: ['2026-02-01'] }), { statusCode: 400, expose: true });
  assert.throws(() => parseAdminDateRange({ startDate: '2026-03-01', endDate: '2026-02-28' }), { statusCode: 400, expose: true });
});

test('calculates operational rates against all requests and handles empty ranges', () => {
  assert.deepEqual(calculateOperationalMetrics({
    total_requests: 8,
    provider_responded_requests: 5,
    cancelled_requests: 2,
    completed_requests: 3
  }), {
    provider_response_rate: 62.5,
    cancellation_rate: 25,
    booking_conversion_rate: 37.5
  });
  assert.deepEqual(calculateOperationalMetrics(), {
    provider_response_rate: 0,
    cancellation_rate: 0,
    booking_conversion_rate: 0
  });
});
