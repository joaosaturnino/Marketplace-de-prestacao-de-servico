import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { applyDatabaseMigrations, assertDatabaseMigrationsCurrent } from './services/migrations.js';
import { startPaymentReconciliationScheduler, stopPaymentReconciliationScheduler } from './services/payment-reconciliation.js';
import { validateProductionDatabaseSafety } from './services/production-safety.js';
import { closeLiveUpdateStreams } from './services/live-updates.js';

try {
  if (config.runMigrationsOnStartup) await applyDatabaseMigrations();
  else await assertDatabaseMigrationsCurrent();
  await validateProductionDatabaseSafety();
} catch (error) {
  console.error('Não foi possível validar ou aplicar as migrações do banco.', error);
  await pool.end();
  process.exit(1);
}

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`API rodando na porta ${config.port}`);
  startPaymentReconciliationScheduler();
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Porta ${config.port} já está em uso. Encerre a API antiga ou defina outra porta com PORT=${config.port + 1}.`);
    process.exit(1);
  }
  console.error(error);
  process.exit(1);
});

async function shutdown(signal) {
  console.log(`${signal} recebido. Encerrando API com segurança.`);
  stopPaymentReconciliationScheduler();
  closeLiveUpdateStreams();
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
