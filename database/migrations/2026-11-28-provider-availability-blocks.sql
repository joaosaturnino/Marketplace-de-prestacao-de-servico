CREATE TABLE IF NOT EXISTS provider_availability_blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  provider_id INT NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  reason VARCHAR(160),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_provider_availability_blocks_range (provider_id, starts_at, ends_at),
  FOREIGN KEY (provider_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
