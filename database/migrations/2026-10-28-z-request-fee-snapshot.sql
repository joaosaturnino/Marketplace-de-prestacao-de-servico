ALTER TABLE service_requests
  ADD COLUMN service_fee_rate DECIMAL(5,2) NULL AFTER total_amount;

UPDATE service_requests
SET service_fee_rate = CASE
  WHEN total_amount > 0 THEN ROUND((platform_fee / total_amount) * 100, 2)
  ELSE 0
END
WHERE service_fee_rate IS NULL;

ALTER TABLE service_requests
  MODIFY COLUMN service_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 12.00;
