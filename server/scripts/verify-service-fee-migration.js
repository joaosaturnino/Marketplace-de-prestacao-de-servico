import { pool, query } from '../src/db.js';

try {
  const columns = await query(
    `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'services'
      AND COLUMN_NAME = 'service_fee_rate'`
  );

  if (columns.length !== 1 || columns[0].DATA_TYPE !== 'decimal' || columns[0].IS_NULLABLE !== 'YES') {
    throw new Error('A coluna services.service_fee_rate não está disponível com a estrutura esperada.');
  }

  const migrations = await query(
    `SELECT name, applied_at
    FROM schema_migrations
    WHERE name IN (
      '2026-10-28-service-specific-fees.sql',
      '2026-10-28-z-request-fee-snapshot.sql'
    )
    ORDER BY name`
  );

  if (migrations.length !== 2) {
    throw new Error('As migrações de taxas específicas e histórico financeiro ainda não foram registradas.');
  }

  const requestColumns = await query(
    `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'service_requests'
      AND COLUMN_NAME = 'service_fee_rate'`
  );
  if (requestColumns.length !== 1 || requestColumns[0].DATA_TYPE !== 'decimal' || requestColumns[0].IS_NULLABLE !== 'NO') {
    throw new Error('A coluna histórica service_requests.service_fee_rate não está disponível com a estrutura esperada.');
  }

  const providers = await query(
    `SELECT u.id
    FROM users u
    WHERE u.role = 'PRESTADOR'
    ORDER BY u.id
    LIMIT 25`
  );
  const providerIds = providers.map((provider) => provider.id);
  const services = providerIds.length
    ? await query(
      `SELECT s.id, s.provider_id, s.title, c.name AS category_name, s.status, s.service_fee_rate
      FROM services s
      JOIN service_categories c ON c.id = s.category_id
      WHERE s.provider_id IN (${providerIds.map(() => '?').join(', ')})
      ORDER BY s.title`,
      providerIds
    )
    : [];

  if (services.some((service) => !providerIds.includes(service.provider_id))) {
    throw new Error('A consulta administrativa retornou um serviço fora dos prestadores selecionados.');
  }

  console.log('Migração de taxas específicas verificada com sucesso.');
  console.log(JSON.stringify({
    column: columns[0],
    requestColumn: requestColumns[0],
    migrations,
    adminQuery: { providersChecked: providers.length, servicesChecked: services.length }
  }, null, 2));
} finally {
  await pool.end();
}
