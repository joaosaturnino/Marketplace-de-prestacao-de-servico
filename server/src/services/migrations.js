import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrationsDirectory = fileURLToPath(new URL('../../../database/migrations/', import.meta.url));
const migrationFilePattern = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.sql$/;

export function migrationChecksum(contents) {
  return crypto.createHash('sha256').update(contents).digest('hex');
}

export function sortMigrationNames(names) {
  return [...names].filter((name) => migrationFilePattern.test(name)).sort((first, second) => first.localeCompare(second));
}

export async function loadMigrationFiles() {
  const names = sortMigrationNames(await fs.readdir(migrationsDirectory));
  return Promise.all(names.map(async (name) => {
    const sql = (await fs.readFile(path.join(migrationsDirectory, name), 'utf8')).trim();
    return { name, sql, checksum: migrationChecksum(sql) };
  }));
}

export function buildMigrationStatus(files, appliedRows = []) {
  const applied = new Map(appliedRows.map((migration) => [migration.name, migration.checksum]));
  const rows = files.filter((file) => file.sql).map((file) => ({
    name: file.name,
    checksum: file.checksum,
    appliedChecksum: applied.get(file.name) || null,
    status: !applied.has(file.name) ? 'PENDING' : applied.get(file.name) === file.checksum ? 'APPLIED' : 'MODIFIED'
  }));
  const localNames = new Set(files.map((file) => file.name));
  for (const migration of appliedRows) {
    if (!localNames.has(migration.name)) {
      rows.push({ name: migration.name, checksum: null, appliedChecksum: migration.checksum, status: 'MISSING_FILE' });
    }
  }
  rows.sort((first, second) => first.name.localeCompare(second.name));
  return {
    rows,
    summary: {
      applied: rows.filter((row) => row.status === 'APPLIED').length,
      pending: rows.filter((row) => row.status === 'PENDING').length,
      modified: rows.filter((row) => row.status === 'MODIFIED').length,
      missingFiles: rows.filter((row) => row.status === 'MISSING_FILE').length
    }
  };
}

export async function getDatabaseMigrationStatus() {
  const { query } = await import('../db.js');
  const files = await loadMigrationFiles();
  let appliedRows = [];
  let tableExists = true;
  try {
    appliedRows = await query('SELECT name, checksum, applied_at FROM schema_migrations ORDER BY name');
  } catch (error) {
    if (error?.code !== 'ER_NO_SUCH_TABLE') throw error;
    tableExists = false;
  }
  return { ...buildMigrationStatus(files, appliedRows), tableExists };
}

export async function assertDatabaseMigrationsCurrent() {
  const status = await getDatabaseMigrationStatus();
  const { pending, modified, missingFiles } = status.summary;
  if (pending || modified || missingFiles) {
    throw new Error(`Banco com migrações inconsistentes: ${pending} pendente(s), ${modified} modificada(s), ${missingFiles} arquivo(s) ausente(s). Execute npm run db:migrate antes de iniciar a API.`);
  }
  return status;
}

export function splitSqlStatements(source) {
  const statements = [];
  let current = '';
  let quote = null;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      current += char;
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      current += char;
      if (char === '*' && next === '/') {
        current += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (!quote && char === '-' && next === '-' && /\s/.test(source[index + 2] || '')) {
      current += char + next;
      index += 1;
      lineComment = true;
      continue;
    }
    if (!quote && char === '/' && next === '*') {
      current += char + next;
      index += 1;
      blockComment = true;
      continue;
    }
    if (quote) {
      current += char;
      if (char === '\\' && next) {
        current += next;
        index += 1;
      } else if (char === quote) {
        if (next === quote && quote !== '`') {
          current += next;
          index += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (char === '\'' || char === '"' || char === '`') {
      quote = char;
      current += char;
      continue;
    }
    if (char === ';') {
      if (current.trim()) statements.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

export function splitSqlList(source) {
  const parts = [];
  let current = '';
  let quote = null;
  let parentheses = 0;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (quote) {
      current += char;
      if (char === '\\' && next) {
        current += next;
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '\'' || char === '"' || char === '`') {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(') parentheses += 1;
    if (char === ')') parentheses = Math.max(0, parentheses - 1);
    if (char === ',' && parentheses === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

function conditionalColumnAdditions(statement) {
  const alter = statement.match(/^([\s\S]*?\bALTER\s+TABLE\s+`?([a-zA-Z0-9_]+)`?\s+)([\s\S]+)$/i);
  if (!alter || !/\bADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\b/i.test(alter[3])) return null;
  return { prefix: alter[1], table: alter[2], clauses: splitSqlList(alter[3]) };
}

export function normalizeConditionalColumnAdditions(statement, existingColumns = []) {
  const parsed = conditionalColumnAdditions(statement);
  if (!parsed) return statement;

  const existing = new Set(existingColumns.map((column) => String(column).toLowerCase()));
  const clauses = parsed.clauses.flatMap((clause) => {
    const addition = clause.match(/^ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+`?([a-zA-Z0-9_]+)`?\b/i);
    if (!addition) return [clause];
    if (existing.has(addition[1].toLowerCase())) return [];
    return [clause.replace(/^ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\b/i, 'ADD COLUMN')];
  });

  return clauses.length ? `${parsed.prefix}${clauses.join(', ')}` : null;
}

async function executeMigrationStatement(connection, statement) {
  const parsed = conditionalColumnAdditions(statement);
  if (!parsed) return connection.query(statement);

  const requestedColumns = parsed.clauses
    .map((clause) => clause.match(/^ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+`?([a-zA-Z0-9_]+)`?\b/i)?.[1])
    .filter(Boolean);
  const placeholders = requestedColumns.map(() => '?').join(', ');
  const [rows] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME IN (${placeholders})`,
    [parsed.table, ...requestedColumns]
  );
  const compatibleStatement = normalizeConditionalColumnAdditions(statement, rows.map((row) => row.COLUMN_NAME));
  if (compatibleStatement) await connection.query(compatibleStatement);
}

export async function applyDatabaseMigrations() {
  const { pool } = await import('../db.js');
  const connection = await pool.getConnection();

  try {
    await connection.execute(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(180) NOT NULL UNIQUE,
        checksum CHAR(64) NOT NULL,
        applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    );

    const [appliedRows] = await connection.execute('SELECT name, checksum FROM schema_migrations ORDER BY name');
    const applied = new Map(appliedRows.map((migration) => [migration.name, migration.checksum]));
    const files = await loadMigrationFiles();

    for (const file of files) {
      const { name, sql, checksum } = file;
      if (!sql) continue;
      const previousChecksum = applied.get(name);

      if (previousChecksum) {
        if (previousChecksum !== checksum) {
          throw new Error(`A migração ${name} foi modificada depois de aplicada.`);
        }
        continue;
      }

      const statements = splitSqlStatements(sql);
      for (const statement of statements) {
        await executeMigrationStatement(connection, statement);
      }
      await connection.execute(
        'INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)',
        [name, checksum]
      );
      console.log(`Migração aplicada: ${name}`);
    }
  } finally {
    connection.release();
  }
}
