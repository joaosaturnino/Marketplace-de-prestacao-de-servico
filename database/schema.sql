CREATE DATABASE IF NOT EXISTS prestacao_servicos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE prestacao_servicos;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CLIENTE', 'PRESTADOR', 'ADMIN') NOT NULL,
  status ENUM('ATIVO', 'BLOQUEADO') NOT NULL DEFAULT 'ATIVO',
  failed_login_attempts INT NOT NULL DEFAULT 0,
  locked_until DATETIME,
  last_login_at DATETIME,
  password_changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  two_factor_secret VARCHAR(255),
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  event_type VARCHAR(80) NOT NULL,
  severity ENUM('INFO', 'WARN', 'ALERT') NOT NULL DEFAULT 'INFO',
  ip_address VARCHAR(64),
  user_agent VARCHAR(255),
  metadata JSON,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_security_events_user_created (user_id, created_at),
  INDEX idx_security_events_type_created (event_type, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_password_reset_tokens_user (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_sessions (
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
);

CREATE TABLE IF NOT EXISTS notifications (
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
);

CREATE TABLE IF NOT EXISTS user_device_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  platform ENUM('EXPO', 'FIREBASE') NOT NULL DEFAULT 'EXPO',
  device_name VARCHAR(120),
  last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_device_token (user_id, token),
  INDEX idx_device_tokens_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id INT PRIMARY KEY,
  email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  service_updates BOOLEAN NOT NULL DEFAULT TRUE,
  billing_updates BOOLEAN NOT NULL DEFAULT TRUE,
  marketing_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS provider_verification_requests (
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
);

CREATE TABLE IF NOT EXISTS client_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  phone VARCHAR(30),
  city VARCHAR(90),
  state VARCHAR(2),
  address VARCHAR(180),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS client_addresses (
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
);

CREATE TABLE IF NOT EXISTS provider_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  phone VARCHAR(30),
  document VARCHAR(30),
  city VARCHAR(90),
  state VARCHAR(2),
  bio TEXT,
  rating DECIMAL(3,2) NOT NULL DEFAULT 0,
  service_fee_rate DECIMAL(5,2) NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS provider_availability (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  weekday TINYINT UNSIGNED NOT NULL,
  start_time TIME NOT NULL DEFAULT '08:00:00',
  end_time TIME NOT NULL DEFAULT '18:00:00',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_provider_availability_day (provider_id, weekday),
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS provider_availability_blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  reason VARCHAR(160),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_provider_availability_blocks_range (provider_id, starts_at, ends_at),
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS provider_portfolio (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(700) NOT NULL,
  image_url VARCHAR(500),
  project_url VARCHAR(500),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_provider_portfolio_provider (provider_id, created_at),
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS client_favorite_providers (
  client_id INT NOT NULL,
  provider_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (client_id, provider_id),
  FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS platform_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  updated_by INT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS provider_payout_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL UNIQUE,
  payout_method ENUM('PIX', 'CONTA_BANCARIA') NOT NULL DEFAULT 'PIX',
  pix_key VARCHAR(160),
  bank_name VARCHAR(120),
  agency VARCHAR(20),
  account_number VARCHAR(40),
  account_type ENUM('CORRENTE', 'POUPANCA') DEFAULT 'CORRENTE',
  holder_name VARCHAR(120),
  document VARCHAR(30),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS provider_balances (
  provider_id INT PRIMARY KEY,
  available_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  pending_fee_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS service_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(90) NOT NULL UNIQUE,
  description VARCHAR(255),
  service_fee_rate DECIMAL(5,2) NULL
);

CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  category_id INT NOT NULL,
  title VARCHAR(140) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  service_fee_rate DECIMAL(5,2) NULL,
  status ENUM('ATIVO', 'PAUSADO') NOT NULL DEFAULT 'ATIVO',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES service_categories(id)
);

CREATE TABLE IF NOT EXISTS plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(90) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL,
  target_role ENUM('CLIENTE', 'PRESTADOR') NOT NULL DEFAULT 'PRESTADOR',
  monthly_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  commission_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
  late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  billing_due_days INT NOT NULL DEFAULT 3,
  max_services INT,
  max_requests_per_month INT,
  support_level VARCHAR(90) NOT NULL DEFAULT 'Padrao',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS provider_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  plan_id INT NOT NULL,
  status ENUM('ATIVA', 'CANCELADA', 'EXPIRADA') NOT NULL DEFAULT 'ATIVA',
  starts_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ends_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

CREATE TABLE IF NOT EXISTS client_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  plan_id INT NOT NULL,
  status ENUM('ATIVA', 'CANCELADA', 'EXPIRADA') NOT NULL DEFAULT 'ATIVA',
  starts_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ends_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

CREATE TABLE IF NOT EXISTS plan_billing (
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
  paid_at DATETIME,
  canceled_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

CREATE TABLE IF NOT EXISTS service_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  idempotency_key VARCHAR(80),
  service_id INT NOT NULL,
  provider_id INT NOT NULL,
  scheduled_at DATETIME,
  address VARCHAR(180),
  notes TEXT,
  status ENUM('SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO') NOT NULL DEFAULT 'SOLICITADO',
  subtotal_amount DECIMAL(10,2),
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  coupon_id INT,
  total_amount DECIMAL(10,2) NOT NULL,
  service_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00,
  platform_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  provider_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_requests_client_idempotency (client_id, idempotency_key),
  FOREIGN KEY (client_id) REFERENCES users(id),
  FOREIGN KEY (provider_id) REFERENCES users(id),
  FOREIGN KEY (service_id) REFERENCES services(id)
);

CREATE TABLE IF NOT EXISTS coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL,
  discount_type ENUM('PERCENTUAL', 'FIXO') NOT NULL DEFAULT 'PERCENTUAL',
  discount_value DECIMAL(10,2) NOT NULL,
  minimum_order_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  maximum_discount DECIMAL(10,2),
  usage_limit INT,
  per_user_limit INT NOT NULL DEFAULT 1,
  uses_count INT NOT NULL DEFAULT 0,
  starts_at DATETIME,
  ends_at DATETIME,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_coupons_active_period (is_active, starts_at, ends_at),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coupon_id INT NOT NULL,
  user_id INT NOT NULL,
  request_id INT NOT NULL UNIQUE,
  discount_amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_coupon_redemptions_coupon_user (coupon_id, user_id),
  FOREIGN KEY (coupon_id) REFERENCES coupons(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL UNIQUE,
  client_id INT NOT NULL,
  provider_id INT NOT NULL,
  rating INT NOT NULL,
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS service_request_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  sender_id INT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS request_reschedules (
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
);

CREATE TABLE IF NOT EXISTS service_disputes (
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
);

CREATE TABLE IF NOT EXISTS support_tickets (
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
);

CREATE TABLE IF NOT EXISTS support_ticket_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_id INT NOT NULL,
  sender_id INT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL UNIQUE,
  payer_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method ENUM('PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'BOLETO') NOT NULL DEFAULT 'PIX',
  status ENUM('PENDENTE', 'PAGO', 'ESTORNADO') NOT NULL DEFAULT 'PENDENTE',
  provider VARCHAR(30) NOT NULL DEFAULT 'DEMO',
  external_id VARCHAR(191),
  external_status VARCHAR(80),
  checkout_url TEXT,
  provider_payload JSON,
  pix_code VARCHAR(80),
  pix_qr_payload TEXT,
  boleto_code VARCHAR(48),
  boleto_digitable_line VARCHAR(100),
  boleto_due_date DATE,
  card_brand VARCHAR(40),
  card_last4 VARCHAR(4),
  provider_fee_status ENUM('NAO_APLICA', 'DESCONTADA', 'PENDENTE') NOT NULL DEFAULT 'NAO_APLICA',
  paid_at DATETIME,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payments_provider_external (provider, external_id),
  FOREIGN KEY (request_id) REFERENCES service_requests(id),
  FOREIGN KEY (payer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  provider VARCHAR(30) NOT NULL,
  event_id VARCHAR(191) NOT NULL,
  event_type VARCHAR(120),
  status ENUM('RECEBIDO', 'PROCESSADO', 'IGNORADO', 'FALHOU') NOT NULL DEFAULT 'RECEBIDO',
  payload_hash CHAR(64) NOT NULL,
  error_message VARCHAR(500),
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME,
  UNIQUE KEY uq_payment_webhook_provider_event (provider, event_id),
  INDEX idx_payment_webhook_status_received (status, received_at)
);

CREATE TABLE IF NOT EXISTS financial_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT,
  provider_id INT,
  type ENUM('ENTRADA', 'TAXA_PLATAFORMA', 'REPASSE_PRESTADOR', 'ESTORNO', 'TAXA_DINHEIRO_COBRADA', 'TAXA_DINHEIRO_PENDENTE', 'TAXA_DINHEIRO_COMPENSADA', 'SAQUE_PRESTADOR') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES service_requests(id),
  FOREIGN KEY (provider_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method ENUM('PIX', 'CONTA_BANCARIA') NOT NULL DEFAULT 'PIX',
  status ENUM('SOLICITADO', 'PROCESSANDO', 'PAGO', 'RECUSADO') NOT NULL DEFAULT 'PROCESSANDO',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at DATETIME,
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
);

INSERT IGNORE INTO service_categories (id, name, description) VALUES
  (1, 'Limpeza', 'Servicos residenciais e comerciais de limpeza'),
  (2, 'Eletrica', 'Instalacoes e reparos eletricos'),
  (3, 'Encanamento', 'Reparos hidraulicos e manutencao'),
  (4, 'Beleza', 'Atendimentos esteticos e cuidados pessoais'),
  (5, 'Tecnologia', 'Suporte tecnico e configuracoes digitais');
