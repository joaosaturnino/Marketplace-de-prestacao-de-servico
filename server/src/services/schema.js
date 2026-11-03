import { config } from '../config.js';
import { query } from '../db.js';

const runtimeColumns = [
  {
    table: 'provider_profiles',
    column: 'service_fee_rate',
    statement: 'ALTER TABLE provider_profiles ADD COLUMN service_fee_rate DECIMAL(5,2) NULL AFTER rating'
  }
];

export async function ensureRuntimeSchema() {
  for (const migration of runtimeColumns) {
    const rows = await query(
      `SELECT COUNT(*) AS total
      FROM information_schema.columns
      WHERE table_schema = ? AND table_name = ? AND column_name = ?`,
      [config.db.database, migration.table, migration.column]
    );

    if (Number(rows[0]?.total || 0) > 0) continue;

    await query(migration.statement);
    console.log(`Migração aplicada: ${migration.table}.${migration.column}`);
  }
}

