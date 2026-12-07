import cors from 'cors';
import crypto from 'node:crypto';
import express from 'express';
import { config } from './config.js';
import { query, testDatabaseConnection } from './db.js';
import { rateLimit, requireJson, securityHeaders } from './middleware/security.js';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import messageRoutes from './routes/messages.js';
import notificationRoutes from './routes/notifications.js';
import operationRoutes from './routes/operations.js';
import payoutRoutes from './routes/payouts.js';
import liveUpdateRoutes from './routes/live-updates.js';
import paymentWebhookRoutes from './routes/payment-webhooks.js';
import profileRoutes from './routes/profile.js';
import promotionRoutes from './routes/promotions.js';
import providerRoutes from './routes/providers.js';
import requestRoutes from './routes/requests.js';
import reviewRoutes from './routes/reviews.js';
import securityRoutes from './routes/security.js';
import serviceRoutes from './routes/services.js';
import supportRoutes from './routes/support.js';
import verificationRoutes from './routes/verification.js';
import workspaceRoutes from './routes/workspace.js';
import { normalizeMetricPath, normalizeRequestId, recordHttpRequest, renderPrometheusMetrics } from './services/observability.js';
import { publishLiveUpdate } from './services/live-updates.js';

function isAllowedOrigin(origin) {
  if (!origin || config.clientUrls.includes(origin)) return true;
  if (config.isProduction) return false;

  try {
    const url = new URL(origin);
    const privateHost = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(url.hostname);
    return privateHost && ['4173', '4174', '5173'].includes(url.port);
  } catch {
    return false;
  }
}

export function requestContextMiddleware(req, res, next) {
  const requestId = normalizeRequestId(req.headers['x-request-id']) || crypto.randomUUID();
  const started = performance.now();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  const originalJson = res.json.bind(res);
  res.json = (payload) => {
    if (res.statusCode >= 400 && payload && typeof payload === 'object' && !Array.isArray(payload) && !payload.requestId) {
      return originalJson({ ...payload, requestId });
    }
    return originalJson(payload);
  };
  res.on('finish', () => {
    const durationMs = Math.round(performance.now() - started);
    recordHttpRequest({ method: req.method, path: req.originalUrl, status: res.statusCode, durationMs });
    const changedData = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
      && res.statusCode >= 200
      && res.statusCode < 300
      && !normalizeMetricPath(req.originalUrl).startsWith('/api/auth/');
    if (changedData) publishLiveUpdate();
    const isUnsupportedSocketIoProbe = req.method === 'GET' && /^\/socket\.io\/?$/.test(normalizeMetricPath(req.originalUrl));
    if (config.isProduction || (res.statusCode >= 400 && !isUnsupportedSocketIoProbe)) {
      console.log(JSON.stringify({ requestId, method: req.method, path: normalizeMetricPath(req.originalUrl), status: res.statusCode, durationMs }));
    }
  });
  next();
}

export const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error('Origem não autorizada pelo CORS.'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  credentials: false,
  optionsSuccessStatus: 204
};

export function createApp({ startedAt = new Date() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(requestContextMiddleware);
  app.use(cors(corsOptions));
  app.use(rateLimit({ windowMs: 60_000, max: 180, keyPrefix: 'api' }));
  app.use('/api/webhooks/payments', express.raw({ type: 'application/json', limit: '256kb' }), paymentWebhookRoutes);
  app.use(express.json({ limit: '1mb' }));
  app.use(requireJson);
  app.use(securityHeaders);
  app.use((_req, res, next) => {
    if (config.isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  app.get('/api/health/live', (_req, res) => {
    res.json({ status: 'ok', uptimeSeconds: Math.floor(process.uptime()), timestamp: new Date().toISOString() });
  });

  async function readinessHandler(_req, res, next) {
    try {
      await testDatabaseConnection();
      const settings = await query("SELECT setting_key, setting_value FROM platform_settings WHERE setting_key IN ('payment_provider', 'email_provider', 'push_provider')");
      const paymentProvider = settings.find((item) => item.setting_key === 'payment_provider')?.setting_value || 'DEMO';
      const { paymentProviderReadiness } = await import('./services/payment-gateways.js');
      res.json({
        status: 'ok',
        database: 'ok',
      databaseSecurity: {
        tls: config.dbTls.enabled,
        verifyCertificate: config.dbTls.enabled && config.dbTls.rejectUnauthorized
      },
        uptimeSeconds: Math.floor(process.uptime()),
        startedAt: startedAt.toISOString(),
        timestamp: new Date().toISOString(),
        integrations: {
          ...Object.fromEntries(settings.map((item) => [item.setting_key, item.setting_value])),
          payment_readiness: paymentProviderReadiness(paymentProvider)
        }
      });
    } catch (error) {
      next(error);
    }
  }

  app.get('/api/health', readinessHandler);
  app.get('/api/health/ready', readinessHandler);

  app.get('/api/metrics', (req, res) => {
    const authorization = String(req.headers.authorization || '');
    const expectedAuthorization = `Bearer ${config.metricsToken}`;
    const providedBuffer = Buffer.from(authorization);
    const expectedBuffer = Buffer.from(expectedAuthorization);
    const validToken = providedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(providedBuffer, expectedBuffer);
    if (config.metricsToken && !validToken) {
      return res.status(401).json({ message: 'Token de métricas inválido.' });
    }
    if (config.isProduction && !config.metricsToken) {
      return res.status(503).json({ message: 'METRICS_TOKEN não configurado.' });
    }
    res.type('text/plain; version=0.0.4').send(renderPrometheusMetrics());
  });

  app.use('/api/live-updates', liveUpdateRoutes);
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, max: 30, keyPrefix: 'auth' }), authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/operations', operationRoutes);
  app.use('/api/promotions', promotionRoutes);
  app.use('/api/payouts', payoutRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/providers', providerRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/security', securityRoutes);
  app.use('/api/verification', verificationRoutes);
  app.use('/api/workspace', workspaceRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: 'Rota não encontrada.' });
  });

  app.use((error, req, res, _next) => {
    const errorLog = {
      requestId: req.requestId,
      method: req.method,
      path: normalizeMetricPath(req.originalUrl),
      status: Number(error?.statusCode || error?.status || 500),
      errorName: error?.name || 'Error',
      ...(config.isProduction ? {} : { errorMessage: error?.message, stack: error?.stack })
    };
    console.error(JSON.stringify(errorLog));
    if (error?.message === 'Origem não autorizada pelo CORS.') {
      return res.status(403).json({ message: error.message });
    }
    if (error?.type === 'entity.too.large') {
      return res.status(413).json({ message: 'Payload muito grande.' });
    }
    if (error?.statusCode && error?.expose) {
      return res.status(error.statusCode).json({ message: error.message, requestId: req.requestId });
    }
    return res.status(500).json({ message: 'Erro interno do servidor.', requestId: req.requestId });
  });

  return app;
}
