import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeMetricPath, normalizeRequestId, recordHttpRequest, renderPrometheusMetrics, resetObservabilityForTests } from './observability.js';

test('normaliza identificadores para limitar cardinalidade das métricas', () => {
  assert.equal(normalizeMetricPath('/api/requests/123?verbose=true'), '/api/requests/:id');
  assert.equal(normalizeMetricPath('/api/security/sessions/550e8400-e29b-41d4-a716-446655440000'), '/api/security/sessions/:id');
});

test('aceita somente identificadores de requisição seguros', () => {
  assert.equal(normalizeRequestId('mobile:session_123-abc'), 'mobile:session_123-abc');
  assert.equal(normalizeRequestId('identificador com espaços'), '');
  assert.equal(normalizeRequestId('x'.repeat(65)), '');
});

test('renderiza contadores e duração no formato Prometheus', () => {
  resetObservabilityForTests();
  recordHttpRequest({ method: 'GET', path: '/api/requests/42', status: 200, durationMs: 25 });
  const output = renderPrometheusMetrics();
  assert.match(output, /praja_http_requests_total\{method="GET",path="\/api\/requests\/:id",status="200"\} 1/);
  assert.match(output, /praja_http_request_duration_seconds_count\{method="GET",path="\/api\/requests\/:id",status="200"\} 1/);
});
