import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMigrationStatus, migrationChecksum, normalizeConditionalColumnAdditions, sortMigrationNames, splitSqlList, splitSqlStatements } from './migrations.js';

test('ordena somente arquivos de migração válidos', () => {
  assert.deepEqual(
    sortMigrationNames(['README.md', '2026-11-02-segunda.sql', '2026-10-26-primeira.sql', 'rascunho.sql']),
    ['2026-10-26-primeira.sql', '2026-11-02-segunda.sql']
  );
});

test('gera checksum estável e sensível ao conteúdo', () => {
  assert.equal(migrationChecksum('SELECT 1;'), migrationChecksum('SELECT 1;'));
  assert.notEqual(migrationChecksum('SELECT 1;'), migrationChecksum('SELECT 2;'));
});

test('separa múltiplas instruções sem quebrar textos e comentários', () => {
  const sql = `
    CREATE TABLE demo (value VARCHAR(80));
    INSERT INTO demo VALUES ('texto; preservado');
    -- comentário; preservado
    UPDATE demo SET value = "outro; texto";
  `;
  const statements = splitSqlStatements(sql);
  assert.equal(statements.length, 3);
  assert.match(statements[1], /texto; preservado/);
  assert.match(statements[2], /outro; texto/);
});

test('classifica migrações pendentes, modificadas e arquivos ausentes', () => {
  const files = [
    { name: '2026-01-01-a.sql', sql: 'SELECT 1', checksum: 'igual' },
    { name: '2026-01-02-b.sql', sql: 'SELECT 2', checksum: 'novo' },
    { name: '2026-01-03-c.sql', sql: 'SELECT 3', checksum: 'pendente' }
  ];
  const status = buildMigrationStatus(files, [
    { name: '2026-01-01-a.sql', checksum: 'igual' },
    { name: '2026-01-02-b.sql', checksum: 'antigo' },
    { name: '2025-12-31-removida.sql', checksum: 'sem-arquivo' }
  ]);

  assert.deepEqual(status.summary, { applied: 1, pending: 1, modified: 1, missingFiles: 1 });
  assert.deepEqual(status.rows.map((row) => row.status), ['MISSING_FILE', 'APPLIED', 'MODIFIED', 'PENDING']);
});

test('converte adições condicionais para sintaxe compatível sem repetir colunas existentes', () => {
  const sql = `ALTER TABLE service_requests
    ADD COLUMN IF NOT EXISTS subtotal_amount DECIMAL(10,2) NULL,
    ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0`;
  const compatible = normalizeConditionalColumnAdditions(sql, ['subtotal_amount']);

  assert.match(compatible, /ADD COLUMN discount_amount/i);
  assert.doesNotMatch(compatible, /subtotal_amount/i);
  assert.equal(normalizeConditionalColumnAdditions(sql, ['subtotal_amount', 'discount_amount']), null);
  assert.deepEqual(splitSqlList('DECIMAL(10,2), ADD COLUMN flag BOOLEAN'), ['DECIMAL(10,2)', 'ADD COLUMN flag BOOLEAN']);
});
