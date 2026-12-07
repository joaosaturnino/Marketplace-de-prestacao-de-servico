import 'dotenv/config';
import { validateRuntimeConfig } from './services/config-validation.js';

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || (!isProduction ? 'dev-secret-change-me' : '');

const port = Number(process.env.PORT || 3333);
const paymentReconciliationIntervalMs = Number(process.env.PAYMENT_RECONCILIATION_INTERVAL_MS || (isProduction ? 300_000 : 0));
const metricsToken = process.env.METRICS_TOKEN || '';
const runMigrationsOnStartup = process.env.RUN_MIGRATIONS_ON_STARTUP === undefined
  ? !isProduction
  : process.env.RUN_MIGRATIONS_ON_STARTUP === 'true';
const clientUrls = (process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:4173,http://localhost:4174,http://localhost:5173,http://127.0.0.1:4173,http://127.0.0.1:4174,http://127.0.0.1:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);
const publicApiUrl = (process.env.PUBLIC_API_URL || '').replace(/\/$/, '');
const publicWebUrl = (process.env.PUBLIC_WEB_URL || 'http://localhost:4173').replace(/\/$/, '');
const dbPoolSize = Number(process.env.DB_POOL_SIZE || 10);
const dbConnectTimeoutMs = Number(process.env.DB_CONNECT_TIMEOUT_MS || 10_000);
const dbTlsEnabled = process.env.DB_SSL === 'true';
const dbTlsRejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';

validateRuntimeConfig({
  isProduction,
  port,
  paymentReconciliationIntervalMs,
  metricsToken,
  runMigrationsOnStartup,
  clientUrls,
  jwtSecret,
  publicApiUrl,
  publicWebUrl,
  dbPoolSize,
  dbConnectTimeoutMs,
  dbTlsEnabled
});

export const config = {
  isProduction,
  port,
  paymentReconciliationIntervalMs,
  metricsToken,
  runMigrationsOnStartup,
  trustProxy: process.env.TRUST_PROXY_HOPS ? Number(process.env.TRUST_PROXY_HOPS) : false,
  clientUrls,
  jwtSecret,
  integrations: {
    publicApiUrl,
    publicWebUrl,
    mercadoPago: {
      accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN || '',
      webhookSecret: process.env.MERCADO_PAGO_WEBHOOK_SECRET || ''
    },
    stripe: {
      secretKey: process.env.STRIPE_SECRET_KEY || '',
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ''
    },
    emailFrom: process.env.EMAIL_FROM || 'É pra já <noreply@localhost>',
    resendApiKey: process.env.RESEND_API_KEY || '',
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      password: process.env.SMTP_PASSWORD || ''
    },
    expoAccessToken: process.env.EXPO_ACCESS_TOKEN || ''
  },
  dbDnsServers: (process.env.DB_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean),
  dbFallbackHost: (process.env.DB_FALLBACK_HOST || '').trim(),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'prestacao_servicos',
    waitForConnections: true,
    connectionLimit: dbPoolSize,
    queueLimit: 0,
    connectTimeout: dbConnectTimeoutMs,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    decimalNumbers: true
  },
  dbTls: {
    enabled: dbTlsEnabled,
    rejectUnauthorized: dbTlsRejectUnauthorized
  }
};
