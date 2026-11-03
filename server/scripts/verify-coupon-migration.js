import { pool, query } from '../src/db.js';

try {
  const migrations = await query("SELECT name, applied_at FROM schema_migrations WHERE name = '2026-10-27-promotional-coupons.sql'");
  const columns = await query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'service_requests' AND COLUMN_NAME IN ('subtotal_amount', 'discount_amount', 'coupon_id') ORDER BY COLUMN_NAME");
  const tables = await query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('coupons', 'coupon_redemptions') ORDER BY TABLE_NAME");
  console.log(JSON.stringify({ migrations, columns, tables }, null, 2));
} finally {
  await pool.end();
}
