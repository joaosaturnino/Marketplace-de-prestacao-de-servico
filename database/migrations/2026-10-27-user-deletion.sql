ALTER TABLE users
  ADD COLUMN IF NOT EXISTS deleted_at DATETIME NULL AFTER two_factor_enabled;
