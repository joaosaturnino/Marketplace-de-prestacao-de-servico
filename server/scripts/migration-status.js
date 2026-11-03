import { getDatabaseMigrationStatus } from '../src/services/migrations.js';

try {
  const status = await getDatabaseMigrationStatus();
  console.table(status.rows.map((row) => ({ migration: row.name, status: row.status })));
  console.log(JSON.stringify({ schemaMigrationsTable: status.tableExists, ...status.summary }, null, 2));
  const check = process.argv.includes('--check');
  if (status.summary.modified || status.summary.missingFiles || (check && status.summary.pending)) process.exitCode = 1;
} finally {
  const { pool } = await import('../src/db.js');
  await pool.end();
}
