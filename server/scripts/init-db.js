import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath });

let connection;
const databaseName = process.env.DB_NAME || 'prestacao_servicos';
const isProduction = process.env.NODE_ENV === 'production';
const loadDemoData = !isProduction && process.env.LOAD_DEMO_DATA !== 'false';

try {
  connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  const schema = await fs.readFile(path.join(rootDir, 'database', 'schema.sql'), 'utf8');
  const seed = await fs.readFile(path.join(rootDir, 'database', 'seed.sql'), 'utf8');
  const demoSeed = loadDemoData
    ? await fs.readFile(path.join(rootDir, 'database', 'seed-demo.sql'), 'utf8')
    : null;

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${connection.escapeId(databaseName)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (error) {
    if (error.code !== 'ER_DBACCESS_DENIED_ERROR') throw error;
  }

  await connection.query(`USE ${connection.escapeId(databaseName)}`);
  await connection.query(stripDatabaseDirectives(schema));
  await runMigrations(connection, databaseName);
  await connection.query(stripDatabaseDirectives(seed));
  if (demoSeed) {
    await connection.query(stripDatabaseDirectives(demoSeed));
    console.log('Dados demonstrativos carregados para o ambiente local.');
  }
  await ensureProductionAdmin(connection, isProduction);
  await backfillProviderBalances(connection);
  console.log('Banco MySQL inicializado com sucesso.');
} catch (error) {
  if (error.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('Acesso negado ao MySQL. Confira DB_USER e DB_PASSWORD em server/.env.');
    process.exitCode = 1;
  } else if (error.code === 'ECONNREFUSED') {
    console.error('Nao foi possivel conectar ao MySQL. Confira se o servidor esta rodando.');
    process.exitCode = 1;
  } else {
    throw error;
  }
} finally {
  await connection?.end();
}

async function ensureProductionAdmin(activeConnection, production) {
  if (!production) return;

  const [rows] = await activeConnection.query("SELECT COUNT(*) AS total FROM users WHERE role = 'ADMIN' AND status = 'ATIVO'");
  if (Number(rows[0]?.total || 0) > 0) return;

  const name = String(process.env.BOOTSTRAP_ADMIN_NAME || 'Administrador').trim();
  const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || '');
  const strongPassword = password.length >= 12
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);

  if (!email || !/^\S+@\S+\.\S+$/.test(email) || !strongPassword) {
    throw new Error('Banco de produção sem administrador ativo. Configure BOOTSTRAP_ADMIN_EMAIL e BOOTSTRAP_ADMIN_PASSWORD com pelo menos 12 caracteres, maiúscula, minúscula, número e símbolo.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await activeConnection.execute(
    `INSERT INTO users (name, email, password_hash, role, status)
    VALUES (?, ?, ?, 'ADMIN', 'ATIVO')`,
    [name.slice(0, 120), email, passwordHash]
  );
  console.log('Administrador inicial de produção criado com segurança.');
}

function stripDatabaseDirectives(sql) {
  return sql
    .replace(/^\s*CREATE DATABASE IF NOT EXISTS[^;]+;\s*/im, '')
    .replace(/^\s*USE\s+[^;]+;\s*/im, '');
}

async function runMigrations(connection, databaseName) {
  await connection.query(`USE \`${databaseName}\``);

  await addColumnIfMissing(
    connection,
    databaseName,
    'plans',
    'target_role',
    "ALTER TABLE plans ADD COLUMN target_role ENUM('CLIENTE', 'PRESTADOR') NOT NULL DEFAULT 'PRESTADOR' AFTER description"
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'failed_login_attempts',
    'ALTER TABLE users ADD COLUMN failed_login_attempts INT NOT NULL DEFAULT 0 AFTER status'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'locked_until',
    'ALTER TABLE users ADD COLUMN locked_until DATETIME NULL AFTER failed_login_attempts'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'last_login_at',
    'ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL AFTER locked_until'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'password_changed_at',
    'ALTER TABLE users ADD COLUMN password_changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER last_login_at'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'two_factor_secret',
    'ALTER TABLE users ADD COLUMN two_factor_secret VARCHAR(255) NULL AFTER password_changed_at'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'users',
    'two_factor_enabled',
    'ALTER TABLE users ADD COLUMN two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE AFTER two_factor_secret'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'provider_profiles',
    'service_fee_rate',
    'ALTER TABLE provider_profiles ADD COLUMN service_fee_rate DECIMAL(5,2) NULL AFTER rating'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'plans',
    'max_requests_per_month',
    'ALTER TABLE plans ADD COLUMN max_requests_per_month INT NULL AFTER max_services'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'plans',
    'late_fee_rate',
    'ALTER TABLE plans ADD COLUMN late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER commission_rate'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'plans',
    'billing_due_days',
    'ALTER TABLE plans ADD COLUMN billing_due_days INT NOT NULL DEFAULT 3 AFTER late_fee_rate'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'pix_code',
    'ALTER TABLE payments ADD COLUMN pix_code VARCHAR(80) NULL AFTER status'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'pix_qr_payload',
    'ALTER TABLE payments ADD COLUMN pix_qr_payload TEXT NULL AFTER pix_code'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'boleto_code',
    'ALTER TABLE payments ADD COLUMN boleto_code VARCHAR(48) NULL AFTER pix_qr_payload'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'boleto_digitable_line',
    'ALTER TABLE payments ADD COLUMN boleto_digitable_line VARCHAR(100) NULL AFTER boleto_code'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'boleto_due_date',
    'ALTER TABLE payments ADD COLUMN boleto_due_date DATE NULL AFTER boleto_digitable_line'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'card_brand',
    'ALTER TABLE payments ADD COLUMN card_brand VARCHAR(40) NULL AFTER pix_qr_payload'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'card_last4',
    'ALTER TABLE payments ADD COLUMN card_last4 VARCHAR(4) NULL AFTER card_brand'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'payments',
    'provider_fee_status',
    "ALTER TABLE payments ADD COLUMN provider_fee_status ENUM('NAO_APLICA', 'DESCONTADA', 'PENDENTE') NOT NULL DEFAULT 'NAO_APLICA' AFTER card_last4"
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'financial_transactions',
    'provider_id',
    'ALTER TABLE financial_transactions ADD COLUMN provider_id INT NULL AFTER request_id'
  );

  await connection.query(
    "ALTER TABLE payments MODIFY COLUMN method ENUM('PIX', 'CARTAO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'BOLETO') NOT NULL DEFAULT 'PIX'"
  );
  await connection.query("UPDATE payments SET method = 'CARTAO_CREDITO' WHERE method = 'CARTAO'");
  await connection.query(
    "ALTER TABLE payments MODIFY COLUMN method ENUM('PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'BOLETO') NOT NULL DEFAULT 'PIX'"
  );
  await connection.query(
    "ALTER TABLE financial_transactions MODIFY COLUMN type ENUM('ENTRADA', 'TAXA_PLATAFORMA', 'REPASSE_PRESTADOR', 'ESTORNO', 'TAXA_DINHEIRO_COBRADA', 'TAXA_DINHEIRO_PENDENTE', 'TAXA_DINHEIRO_COMPENSADA', 'SAQUE_PRESTADOR') NOT NULL"
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS service_request_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      request_id INT NOT NULL,
      sender_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS support_tickets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      subject VARCHAR(160) NOT NULL,
      category ENUM('PAGAMENTO', 'ATENDIMENTO', 'PLANO', 'CONTA', 'TECNICO', 'OUTRO') NOT NULL DEFAULT 'OUTRO',
      priority ENUM('BAIXA', 'MEDIA', 'ALTA') NOT NULL DEFAULT 'MEDIA',
      status ENUM('ABERTO', 'EM_ANALISE', 'RESPONDIDO', 'FECHADO') NOT NULL DEFAULT 'ABERTO',
      last_message_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS support_ticket_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      ticket_id INT NOT NULL,
      sender_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS plan_billing (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      target_role ENUM('CLIENTE', 'PRESTADOR') NOT NULL,
      plan_id INT NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
      status ENUM('PENDENTE', 'PAGO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
      boleto_code VARCHAR(48) NOT NULL,
      digitable_line VARCHAR(100) NOT NULL,
      due_date DATE NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES plans(id)
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS security_events (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      event_type VARCHAR(80) NOT NULL,
      severity ENUM('INFO', 'WARN', 'ALERT') NOT NULL DEFAULT 'INFO',
      ip_address VARCHAR(64),
      user_agent VARCHAR(255),
      metadata JSON,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_security_events_user_created (user_id, created_at),
      INDEX idx_security_events_type_created (event_type, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash VARCHAR(255) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at DATETIME,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_password_reset_tokens_user (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS user_sessions (
      id CHAR(36) PRIMARY KEY,
      user_id INT NOT NULL,
      ip_address VARCHAR(64),
      user_agent VARCHAR(255),
      revoked_at DATETIME,
      last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_sessions_user_active (user_id, revoked_at, expires_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(140) NOT NULL,
      message VARCHAR(255) NOT NULL,
      type ENUM('INFO', 'SUCCESS', 'WARNING', 'DANGER') NOT NULL DEFAULT 'INFO',
      action_view VARCHAR(60),
      read_at DATETIME,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_notifications_user_created (user_id, created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS provider_verification_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider_id INT NOT NULL,
      document_type ENUM('CPF', 'CNPJ', 'MEI', 'OUTRO') NOT NULL DEFAULT 'OUTRO',
      document_number VARCHAR(40) NOT NULL,
      document_url VARCHAR(255),
      notes TEXT,
      status ENUM('PENDENTE', 'APROVADO', 'RECUSADO') NOT NULL DEFAULT 'PENDENTE',
      reviewed_by INT,
      review_note TEXT,
      reviewed_at DATETIME,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_provider_verification_status (status, created_at),
      FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS client_addresses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      label VARCHAR(60) NOT NULL,
      address VARCHAR(180) NOT NULL,
      city VARCHAR(90) NOT NULL,
      state CHAR(2) NOT NULL,
      zip_code VARCHAR(12),
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_client_addresses_user (user_id, is_default),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS provider_availability (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider_id INT NOT NULL,
      weekday TINYINT UNSIGNED NOT NULL,
      start_time TIME NOT NULL DEFAULT '08:00:00',
      end_time TIME NOT NULL DEFAULT '18:00:00',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_provider_availability_day (provider_id, weekday),
      FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS provider_portfolio (
      id INT AUTO_INCREMENT PRIMARY KEY,
      provider_id INT NOT NULL,
      title VARCHAR(120) NOT NULL,
      description VARCHAR(700) NOT NULL,
      image_url VARCHAR(500),
      project_url VARCHAR(500),
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_provider_portfolio_provider (provider_id, created_at),
      FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS client_favorite_providers (
      client_id INT NOT NULL,
      provider_id INT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (client_id, provider_id),
      FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS platform_settings (
      setting_key VARCHAR(80) PRIMARY KEY,
      setting_value VARCHAR(255) NOT NULL,
      updated_by INT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS request_reschedules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      request_id INT NOT NULL,
      proposed_by INT NOT NULL,
      proposed_at DATETIME NOT NULL,
      reason VARCHAR(500),
      status ENUM('PENDENTE', 'ACEITO', 'RECUSADO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
      responded_by INT,
      responded_at DATETIME,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_request_reschedules_request (request_id, created_at),
      FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
      FOREIGN KEY (proposed_by) REFERENCES users(id),
      FOREIGN KEY (responded_by) REFERENCES users(id) ON DELETE SET NULL
    )`
  );

  await connection.query(
    `CREATE TABLE IF NOT EXISTS service_disputes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      request_id INT NOT NULL,
      opened_by INT NOT NULL,
      category ENUM('PAGAMENTO', 'QUALIDADE', 'ATRASO', 'CANCELAMENTO', 'CONDUTA', 'OUTRO') NOT NULL,
      description TEXT NOT NULL,
      status ENUM('ABERTA', 'EM_ANALISE', 'RESOLVIDA', 'ENCERRADA') NOT NULL DEFAULT 'ABERTA',
      resolution TEXT,
      resolved_by INT,
      resolved_at DATETIME,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_service_disputes_status (status, created_at),
      INDEX idx_service_disputes_request (request_id, created_at),
      FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
      FOREIGN KEY (opened_by) REFERENCES users(id),
      FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
    )`
  );

  await connection.query(
    `INSERT INTO platform_settings (setting_key, setting_value)
    VALUES
      ('allow_new_registrations', 'true'),
      ('maintenance_notice', ''),
      ('support_email', 'suporte@praja.local'),
      ('service_sla_hours', '24'),
      ('payment_provider', 'DEMO'),
      ('email_provider', 'DISABLED'),
      ('push_provider', 'DISABLED')
    ON DUPLICATE KEY UPDATE setting_key = VALUES(setting_key)`
  );

  await addColumnIfMissing(
    connection,
    databaseName,
    'plan_billing',
    'late_fee_rate',
    'ALTER TABLE plan_billing ADD COLUMN late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER amount'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'plan_billing',
    'paid_at',
    'ALTER TABLE plan_billing ADD COLUMN paid_at DATETIME NULL AFTER due_date'
  );
  await addColumnIfMissing(
    connection,
    databaseName,
    'plan_billing',
    'canceled_at',
    'ALTER TABLE plan_billing ADD COLUMN canceled_at DATETIME NULL AFTER paid_at'
  );
}

async function addColumnIfMissing(connection, databaseName, tableName, columnName, statement) {
  const [rows] = await connection.execute(
    `SELECT COUNT(*) AS total
    FROM information_schema.columns
    WHERE table_schema = ? AND table_name = ? AND column_name = ?`,
    [databaseName, tableName, columnName]
  );

  if (Number(rows[0]?.total || 0) === 0) {
    await connection.query(statement);
  }
}

async function backfillProviderBalances(connection) {
  await connection.query(
    `INSERT INTO provider_balances (provider_id, available_amount, pending_fee_amount)
    SELECT
      sr.provider_id,
      COALESCE(SUM(CASE WHEN p.status = 'PAGO' AND p.method <> 'DINHEIRO' AND sr.status = 'CONCLUIDO' THEN sr.provider_amount ELSE 0 END), 0) -
        COALESCE((SELECT SUM(w.amount) FROM withdrawals w WHERE w.provider_id = sr.provider_id), 0),
      0
    FROM service_requests sr
    JOIN payments p ON p.request_id = sr.id
    GROUP BY sr.provider_id
    ON DUPLICATE KEY UPDATE
      available_amount = GREATEST(provider_balances.available_amount, VALUES(available_amount))`
  );
}
