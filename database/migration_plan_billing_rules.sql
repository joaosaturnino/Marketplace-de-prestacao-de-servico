USE prestacao_servicos;

SET @schema_name = DATABASE();

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE plans ADD COLUMN late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER commission_rate',
    'SELECT 1'
  )
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'plans' AND column_name = 'late_fee_rate'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE plans ADD COLUMN billing_due_days INT NOT NULL DEFAULT 3 AFTER late_fee_rate',
    'SELECT 1'
  )
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'plans' AND column_name = 'billing_due_days'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    COUNT(*) = 0,
    'ALTER TABLE plan_billing ADD COLUMN late_fee_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER amount',
    'SELECT 1'
  )
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'plan_billing' AND column_name = 'late_fee_rate'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
