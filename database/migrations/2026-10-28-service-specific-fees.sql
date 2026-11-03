ALTER TABLE services
  ADD COLUMN service_fee_rate DECIMAL(5,2) NULL AFTER duration_minutes;
