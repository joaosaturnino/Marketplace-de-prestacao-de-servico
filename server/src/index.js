import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { testDatabaseConnection } from './db.js';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import messageRoutes from './routes/messages.js';
import notificationRoutes from './routes/notifications.js';
import planRoutes from './routes/plans.js';
import payoutRoutes from './routes/payouts.js';
import profileRoutes from './routes/profile.js';
import requestRoutes from './routes/requests.js';
import reviewRoutes from './routes/reviews.js';
import securityRoutes from './routes/security.js';
import serviceRoutes from './routes/services.js';
import supportRoutes from './routes/support.js';
import verificationRoutes from './routes/verification.js';
import { rateLimit, requireJson, securityHeaders } from './middleware/security.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.clientUrls.includes(origin)) return callback(null, true);
    return callback(new Error('Origem não autorizada pelo CORS.'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
  optionsSuccessStatus: 204
}));
app.use(rateLimit({ windowMs: 60_000, max: 180, keyPrefix: 'api' }));
app.use(express.json({ limit: '1mb' }));
app.use(requireJson);
app.use(securityHeaders);

app.get('/api/health', async (_req, res, next) => {
  try {
    await testDatabaseConnection();
    res.json({ status: 'ok', database: 'ok' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, max: 30, keyPrefix: 'auth' }), authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error?.message === 'Origem não autorizada pelo CORS.') {
    return res.status(403).json({ message: error.message });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Payload muito grande.' });
  }
  return res.status(500).json({ message: 'Erro interno do servidor.' });
});

const server = app.listen(config.port, () => {
  console.log(`API rodando na porta ${config.port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Porta ${config.port} já está em uso. Encerre a API antiga ou defina outra porta com PORT=${config.port + 1}.`);
    process.exit(1);
  }
  console.error(error);
  process.exit(1);
});
