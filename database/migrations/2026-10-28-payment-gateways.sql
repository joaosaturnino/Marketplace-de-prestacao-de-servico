ALTER TABLE payments
  ADD COLUMN provider VARCHAR(30) NOT NULL DEFAULT 'DEMO' AFTER status,
  ADD COLUMN external_id VARCHAR(191) NULL AFTER provider,
  ADD COLUMN external_status VARCHAR(80) NULL AFTER external_id,
  ADD COLUMN checkout_url TEXT NULL AFTER external_status,
  ADD COLUMN provider_payload JSON NULL AFTER checkout_url,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at,
  ADD UNIQUE KEY uq_payments_provider_external (provider, external_id);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  provider VARCHAR(30) NOT NULL,
  event_id VARCHAR(191) NOT NULL,
  event_type VARCHAR(120) NULL,
  status ENUM('RECEBIDO', 'PROCESSADO', 'IGNORADO', 'FALHOU') NOT NULL DEFAULT 'RECEBIDO',
  payload_hash CHAR(64) NOT NULL,
  error_message VARCHAR(500) NULL,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  UNIQUE KEY uq_payment_webhook_provider_event (provider, event_id),
  INDEX idx_payment_webhook_status_received (status, received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
