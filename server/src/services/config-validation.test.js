import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRuntimeConfig } from './config-validation.js';

const valid = {
  isProduction: true,
  port: 3333,
  dbPoolSize: 10,
  dbConnectTimeoutMs: 10_000,
  paymentReconciliationIntervalMs: 300_000,
  jwtSecret: 'f'.repeat(64),
  metricsToken: 'm'.repeat(64),
  clientUrls: ['https://app.praja.com.br'],
  publicApiUrl: 'https://api.praja.com.br',
  publicWebUrl: 'https://app.praja.com.br',
  dbTlsEnabled: true
};

test('aceita configuração forte de produção', () => {
  assert.doesNotThrow(() => validateRuntimeConfig(valid));
});

test('rejeita segredos de exemplo e origens sem HTTPS em produção', () => {
  assert.throws(
    () => validateRuntimeConfig({
      ...valid,
      jwtSecret: 'dev-secret-change-me',
      metricsToken: 'troque-esta-chave',
      clientUrls: ['http://localhost:4173'],
      publicApiUrl: '',
      publicWebUrl: 'http://localhost:4173',
      dbTlsEnabled: false
    }),
    (error) => error.code === 'INVALID_RUNTIME_CONFIG'
      && error.message.includes('JWT_SECRET')
      && error.message.includes('METRICS_TOKEN')
      && error.message.includes('CLIENT_URLS')
      && error.message.includes('DB_SSL')
  );
});

test('valida limites numéricos também em desenvolvimento', () => {
  assert.throws(() => validateRuntimeConfig({
    ...valid,
    isProduction: false,
    port: 70_000,
    dbPoolSize: 0,
    dbConnectTimeoutMs: 100,
    paymentReconciliationIntervalMs: 1_000
  }), /PORT.*DB_POOL_SIZE.*DB_CONNECT_TIMEOUT_MS.*PAYMENT_RECONCILIATION_INTERVAL_MS/s);
});
