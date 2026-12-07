USE prestáção_serviços;

INSERT IGNORE INTO users (id, name, email, password_hash, role, status) VALUES
  (1, 'Administrador', 'admin@servicos.local', '$2a$10$8aWexE3E8nA09pPHo0ZfgObMxyJFknNI7eapnpTTD2igiwTreSiZi', 'ADMIN', 'ATIVO'),
  (2, 'Cliente Exemplo', 'cliente@servicos.local', '$2a$10$lMkjiJxCrooq3PYrwXv/qOGKqW243NMX3vSW.l1JRJQ3iS0hrW.Yy', 'CLIENTE', 'ATIVO'),
  (3, 'Prestador Exemplo', 'prestador@servicos.local', '$2a$10$51Ul6lEQzSPVikt8Ho2pTOqeFcSRmxpBXJUeGMyOlfTN8MKE0tS0.', 'PRESTADOR', 'ATIVO');

INSERT IGNORE INTO client_profiles (user_id, phone, city, state, address) VALUES
  (2, '(11) 99999-0000', 'São Paulo', 'SP', 'Rua das Flores, 100');

INSERT IGNORE INTO provider_profiles (user_id, phone, document, city, state, bio, rating, is_verified) VALUES
  (3, '(11) 98888-0000', '12345678901', 'São Paulo', 'SP', 'Atendimento profissional com foco em qualidade e pontualidade.', 4.8, TRUE);

INSERT IGNORE INTO provider_subscriptions (id, provider_id, plan_id, status, starts_at, ends_at) VALUES
  (1, 3, 2, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

INSERT IGNORE INTO client_subscriptions (id, client_id, plan_id, status, starts_at, ends_at) VALUES
  (1, 2, 5, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

INSERT IGNORE INTO provider_balances (provider_id, available_amount, pending_fee_amount) VALUES
  (3, 0.00, 0.00);

INSERT IGNORE INTO provider_payout_accounts (provider_id, payout_method, pix_key, holder_name, document) VALUES
  (3, 'PIX', 'prestador@servicos.local', 'Prestador Exemplo', '12345678901');

INSERT IGNORE INTO services (id, provider_id, category_id, title, description, price, duration_minutes, status) VALUES
  (1, 3, 1, 'Limpeza residencial completa', 'Limpeza geral de apartamento ou casa, incluindo cozinha, banheiros e áreas comuns.', 180.00, 240, 'ATIVO'),
  (2, 3, 5, 'Configuração de internet e dispositivos', 'Instalação e configuração de roteadores, impressoras, smart TVs e aplicativos.', 120.00, 90, 'ATIVO');
