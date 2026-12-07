import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { corsOptions, createApp, requestContextMiddleware } from './app.js';
import { renderPrometheusMetrics, resetObservabilityForTests } from './services/observability.js';
import { attachLiveUpdateStream } from './services/live-updates.js';

function contextResponse(statusCode = 200) {
  const response = new EventEmitter();
  response.statusCode = statusCode;
  response.headers = new Map();
  response.setHeader = (name, value) => response.headers.set(name.toLowerCase(), value);
  response.json = (payload) => { response.payload = payload; return response; };
  return response;
}

function registeredRoutes(app) {
  return app._router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods).sort()
    }));
}

test('cria a aplicação HTTP sem iniciar um servidor', () => {
  const app = createApp({ startedAt: new Date('2026-01-01T00:00:00.000Z') });

  assert.equal(typeof app, 'function');
  assert.equal(typeof app.listen, 'function');
  assert.equal(app.listening, undefined);
  assert.deepEqual(registeredRoutes(app), [
    { path: '/api/health/live', methods: ['get'] },
    { path: '/api/health', methods: ['get'] },
    { path: '/api/health/ready', methods: ['get'] },
    { path: '/api/metrics', methods: ['get'] }
  ]);
});

test('liveness não depende do banco de dados', () => {
  const app = createApp();
  const layer = app._router.stack.find((item) => item.route?.path === '/api/health/live');
  let body;

  layer.route.stack[0].handle({}, { json(value) { body = value; } });

  assert.equal(body.status, 'ok');
  assert.equal(typeof body.uptimeSeconds, 'number');
  assert.match(body.timestamp, /^\d{4}-\d{2}-\d{2}T/);
});

test('propaga request id seguro e identifica respostas de erro', () => {
  const req = { headers: { 'x-request-id': 'integration-test-123' }, method: 'GET', originalUrl: '/api/nao-existe?token=segredo' };
  const res = contextResponse(404);
  let advanced = false;
  requestContextMiddleware(req, res, () => { advanced = true; });
  res.json({ message: 'Rota não encontrada.' });

  assert.equal(advanced, true);
  assert.equal(req.requestId, 'integration-test-123');
  assert.equal(res.headers.get('x-request-id'), 'integration-test-123');
  assert.equal(res.payload.requestId, 'integration-test-123');
  assert.equal(res.payload.message, 'Rota não encontrada.');
  assert.doesNotMatch(JSON.stringify(res.payload), /segredo/);
});

test('mantém probes Socket.IO não suportados fora dos logs de desenvolvimento e preserva métricas', () => {
  resetObservabilityForTests();
  const originalLog = console.log;
  const logged = [];
  console.log = (message) => logged.push(message);

  try {
    const req = { headers: {}, method: 'GET', originalUrl: '/socket.io/?EIO=4&transport=polling' };
    const res = contextResponse(404);
    requestContextMiddleware(req, res, () => {});
    res.emit('finish');

    assert.deepEqual(logged, []);
    assert.match(renderPrometheusMetrics(), /method="GET",path="\/socket\.io\/",status="404"/);
  } finally {
    console.log = originalLog;
    resetObservabilityForTests();
  }
});

test('substitui request id inseguro e libera correlação pelo CORS', () => {
  const req = { headers: { 'x-request-id': 'identificador com espaços' }, method: 'GET', originalUrl: '/api/health/live' };
  const res = contextResponse();
  requestContextMiddleware(req, res, () => {});

  assert.match(res.headers.get('x-request-id'), /^[0-9a-f-]{36}$/i);
  assert.ok(corsOptions.allowedHeaders.includes('X-Request-Id'));
  assert.ok(corsOptions.exposedHeaders.includes('X-Request-Id'));
  assert.equal(corsOptions.optionsSuccessStatus, 204);
});

test('notifica streams somente após mutações HTTP concluídas com sucesso', () => {
  const stream = new EventEmitter();
  stream.frames = [];
  stream.destroyed = false;
  stream.writableEnded = false;
  stream.write = (frame) => { stream.frames.push(frame); return true; };
  attachLiveUpdateStream(stream);

  const req = { headers: {}, method: 'PATCH', originalUrl: '/api/requests/123/status' };
  const res = contextResponse(200);
  requestContextMiddleware(req, res, () => {});
  res.emit('finish');
  assert.equal(stream.frames.at(-1), 'event: changed\ndata: {}\n\n');

  stream.emit('close');
  const failedResponse = contextResponse(409);
  requestContextMiddleware({ headers: {}, method: 'POST', originalUrl: '/api/requests' }, failedResponse, () => {});
  failedResponse.emit('finish');
  assert.equal(stream.frames.length, 2);
});
