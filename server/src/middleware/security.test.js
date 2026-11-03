import assert from 'node:assert/strict';
import test from 'node:test';
import { requireJson, securityHeaders } from './security.js';

function responseMock() {
  const headers = new Map();
  return {
    headers,
    statusCode: 200,
    payload: null,
    setHeader(name, value) { headers.set(name, value); },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; }
  };
}

test('aceita POST sem corpo, como encerramento de sessão', () => {
  const req = { method: 'POST', headers: {}, is: () => false };
  const res = responseMock();
  let called = false;

  requireJson(req, res, () => { called = true; });

  assert.equal(called, true);
  assert.equal(res.statusCode, 200);
});

test('rejeita corpo mutável que não seja JSON', () => {
  const req = { method: 'PATCH', headers: { 'content-length': '4' }, is: () => false };
  const res = responseMock();

  requireJson(req, res, () => assert.fail('não deveria avançar'));

  assert.equal(res.statusCode, 415);
  assert.match(res.payload.message, /JSON/);
});

test('aplica cabeçalhos defensivos da API', () => {
  const res = responseMock();
  securityHeaders({}, res, () => {});

  assert.equal(res.headers.get('X-Frame-Options'), 'DENY');
  assert.match(res.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
});
