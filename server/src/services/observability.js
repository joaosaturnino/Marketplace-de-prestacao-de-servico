const counters = new Map();
const durations = new Map();

export function normalizeMetricPath(value) {
  const path = String(value || '/').split('?')[0] || '/';
  return path
    .replace(/\/[0-9]+(?=\/|$)/g, '/:id')
    .replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}(?=\/|$)/gi, '/:id')
    .replace(/\/[A-Za-z0-9_-]{24,}(?=\/|$)/g, '/:token')
    .slice(0, 180);
}

export function normalizeRequestId(value) {
  const requestId = Array.isArray(value) ? value[0] : String(value || '');
  return /^[A-Za-z0-9._:-]{1,64}$/.test(requestId) ? requestId : '';
}

function metricKey(method, path, status) {
  return `${method}|${normalizeMetricPath(path)}|${status}`;
}

export function recordHttpRequest({ method, path, status, durationMs }) {
  const key = metricKey(String(method || 'UNKNOWN').toUpperCase(), path, Number(status || 0));
  counters.set(key, (counters.get(key) || 0) + 1);
  const duration = durations.get(key) || { sumMs: 0, count: 0 };
  duration.sumMs += Math.max(0, Number(durationMs) || 0);
  duration.count += 1;
  durations.set(key, duration);
  if (counters.size > 500) {
    const oldest = counters.keys().next().value;
    counters.delete(oldest);
    durations.delete(oldest);
  }
}

function labelsFor(key) {
  const [method, path, status] = key.split('|');
  const escape = (value) => String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  return `method="${escape(method)}",path="${escape(path)}",status="${escape(status)}"`;
}

export function renderPrometheusMetrics() {
  const memory = process.memoryUsage();
  const lines = [
    '# HELP praja_process_uptime_seconds Tempo de atividade do processo.',
    '# TYPE praja_process_uptime_seconds gauge',
    `praja_process_uptime_seconds ${process.uptime().toFixed(3)}`,
    '# HELP praja_process_resident_memory_bytes Memória residente do processo.',
    '# TYPE praja_process_resident_memory_bytes gauge',
    `praja_process_resident_memory_bytes ${memory.rss}`,
    '# HELP praja_http_requests_total Total de requisições HTTP.',
    '# TYPE praja_http_requests_total counter'
  ];
  for (const [key, value] of counters) lines.push(`praja_http_requests_total{${labelsFor(key)}} ${value}`);
  lines.push('# HELP praja_http_request_duration_seconds_sum Soma das durações HTTP.', '# TYPE praja_http_request_duration_seconds_sum counter');
  for (const [key, value] of durations) lines.push(`praja_http_request_duration_seconds_sum{${labelsFor(key)}} ${(value.sumMs / 1000).toFixed(6)}`);
  lines.push('# HELP praja_http_request_duration_seconds_count Quantidade de medições de duração HTTP.', '# TYPE praja_http_request_duration_seconds_count counter');
  for (const [key, value] of durations) lines.push(`praja_http_request_duration_seconds_count{${labelsFor(key)}} ${value.count}`);
  return `${lines.join('\n')}\n`;
}

export function resetObservabilityForTests() {
  counters.clear();
  durations.clear();
}
