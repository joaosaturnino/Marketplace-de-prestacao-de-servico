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

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS subtotal_amount DECIMAL(10,2) NULL AFTER status,
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER subtotal_amount,
  ADD COLUMN IF NOT EXISTS coupon_id INT NULL AFTER discount_amount;

UPDATE service_requests
SET subtotal_amount = total_amount
WHERE subtotal_amount IS NULL;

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
