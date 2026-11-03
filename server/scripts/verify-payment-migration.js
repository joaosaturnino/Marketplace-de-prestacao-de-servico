import { pool, query } from '../src/db.js';

try {
  const migration = await query(
    "SELECT name, applied_at FROM schema_migrations WHERE name = '2026-10-28-payment-gateways.sql'"
  );
  const columns = await query(
    `SELECT COLUMN_NAME
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'payments'
      AND COLUMN_NAME IN ('provider', 'external_id', 'external_status', 'checkout_url', 'provider_payload', 'updated_at')
    ORDER BY COLUMN_NAME`
  );
  const tables = await query(
    `SELECT TABLE_NAME
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payment_webhook_events'`
  );
  const idempotency = await query(
    `SELECT COUNT(*) AS total
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'service_requests'
      AND INDEX_NAME = 'uq_service_requests_client_idempotency'`
  );
  const result = {
    migrationApplied: migration.length === 1,
    columns: columns.map((item) => item.COLUMN_NAME),
    webhookTable: tables.length === 1,
    requestIdempotencyIndex: Number(idempotency[0]?.total || 0) === 2
  };
  console.log(JSON.stringify(result, null, 2));
  if (!result.migrationApplied || result.columns.length !== 6 || !result.webhookTable || !result.requestIdempotencyIndex) process.exitCode = 1;
} finally {
  await pool.end();
}
