ALTER TABLE service_requests
  ADD COLUMN idempotency_key VARCHAR(80) NULL AFTER client_id,
  ADD UNIQUE KEY uq_service_requests_client_idempotency (client_id, idempotency_key);
