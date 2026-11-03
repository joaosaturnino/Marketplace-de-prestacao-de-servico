import { applyDatabaseMigrations } from '../src/services/migrations.js';

try {
  await applyDatabaseMigrations();
  console.log('Migrações pendentes aplicadas com sucesso.');
} finally {
  const { pool } = await import('../src/db.js');
  await pool.end();
}
