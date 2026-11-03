-- Migração aditiva: não remove nem modifica os dados existentes.
ALTER TABLE provider_profiles
  ADD COLUMN IF NOT EXISTS service_fee_rate DECIMAL(5,2) NULL AFTER rating;

