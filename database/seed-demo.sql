USE prestáção_serviços;

INSERT IGNORE INTO service_categories (name, description) VALUES
  ('Cuidados infantis', 'Servicos de cuidado e acompanhamento de criancas'),
  ('Servicos gerais', 'Pequenos reparos e manutencao residencial'),
  ('Jardinagem', 'Manutencao e cuidados de jardins residenciais'),
  ('Pintura e acabamento', 'Pintura e acabamentos residenciais');

INSERT IGNORE INTO users (id, name, email, password_hash, role, status) VALUES
  (1, 'Administrador', 'admin@servicos.local', '$2a$10$8aWexE3E8nA09pPHo0ZfgObMxyJFknNI7eapnpTTD2igiwTreSiZi', 'ADMIN', 'ATIVO'),
  (2, 'Cliente Exemplo', 'cliente@servicos.local', '$2a$10$lMkjiJxCrooq3PYrwXv/qOGKqW243NMX3vSW.l1JRJQ3iS0hrW.Yy', 'CLIENTE', 'ATIVO'),
  (3, 'Prestador Exemplo', 'prestador@servicos.local', '$2a$10$51Ul6lEQzSPVikt8Ho2pTOqeFcSRmxpBXJUeGMyOlfTN8MKE0tS0.', 'PRESTADOR', 'ATIVO');

INSERT IGNORE INTO users (name, email, password_hash, role, status) VALUES
  ('Administradora de Operações', 'admin.operacao@servicos.local', '$2a$10$cK0AKRERgDR44LtxCAHWoernj3gpfuOOJISbXBDmXoG4T4uoKoMQq', 'ADMIN', 'ATIVO'),
  ('Administrador de Suporte', 'admin.suporte@servicos.local', '$2a$10$cK0AKRERgDR44LtxCAHWoernj3gpfuOOJISbXBDmXoG4T4uoKoMQq', 'ADMIN', 'ATIVO'),
  ('Mariana Souza', 'mariana.cliente@servicos.local', '$2a$10$UqUFrIHZHLWi3KGk5ReNsuxYVJA4SMw9zeOpF2d.qz/8Sq9ExxGHe', 'CLIENTE', 'ATIVO'),
  ('Roberto Lima', 'roberto.cliente@servicos.local', '$2a$10$UqUFrIHZHLWi3KGk5ReNsuxYVJA4SMw9zeOpF2d.qz/8Sq9ExxGHe', 'CLIENTE', 'ATIVO'),
  ('Ana Clara', 'ana.cliente@servicos.local', '$2a$10$UqUFrIHZHLWi3KGk5ReNsuxYVJA4SMw9zeOpF2d.qz/8Sq9ExxGHe', 'CLIENTE', 'ATIVO'),
  ('Carolina Mendes', 'carolina.baba@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Luciana Alves', 'luciana.faxineira@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Marcos Oliveira', 'marcos.faztudo@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Rafael Santos', 'rafael.eletricista@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Beatriz Nunes', 'beatriz.jardineira@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Fernando Ribeiro', 'fernando.encanador@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Paulo Henrique', 'paulo.pintor@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Camila Torres', 'camila.montadora@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO'),
  ('Daniela Rocha', 'daniela.manicure@servicos.local', '$2a$10$rBz9Ke.F1QUC1y/rLLylWOhw3EGcV5uTpayhFhTGkwPO3tHcmjxPC', 'PRESTADOR', 'ATIVO');

INSERT IGNORE INTO client_profiles (user_id, phone, city, state, address) VALUES
  (2, '(11) 99999-0000', 'São Paulo', 'SP', 'Rua das Flores, 100');

INSERT IGNORE INTO client_profiles (user_id, phone, city, state, address)
SELECT id, '(11) 90000-0006', 'São Paulo', 'SP', 'Rua Aurora, 120' FROM users WHERE email = 'mariana.cliente@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0007', 'Guarulhos', 'SP', 'Avenida Central, 240' FROM users WHERE email = 'roberto.cliente@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0008', 'Osasco', 'SP', 'Rua das Acácias, 85' FROM users WHERE email = 'ana.cliente@servicos.local';

INSERT IGNORE INTO provider_profiles (user_id, phone, document, city, state, bio, rating, is_verified) VALUES
  (3, '(11) 98888-0000', '12345678901', 'São Paulo', 'SP', 'Atendimento profissional com foco em qualidade e pontualidade.', 4.8, TRUE);

INSERT IGNORE INTO provider_profiles (user_id, phone, document, city, state, bio, rating, is_verified)
SELECT id, '(11) 90000-0009', NULL, 'São Paulo', 'SP', 'Babá cuidadosa e experiente, com atenção à rotina e segurança das crianças.', 4.9, FALSE FROM users WHERE email = 'carolina.baba@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0010', NULL, 'Guarulhos', 'SP', 'Faxina residencial detalhada, organizada conforme as prioridades da família.', 4.8, FALSE FROM users WHERE email = 'luciana.faxineira@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0011', NULL, 'Osasco', 'SP', 'Pequenos reparos e manutenção residencial com orçamento claro.', 4.7, FALSE FROM users WHERE email = 'marcos.faztudo@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0012', NULL, 'São Paulo', 'SP', 'Instalações e reparos elétricos residenciais com atendimento agendado.', 4.8, FALSE FROM users WHERE email = 'rafael.eletricista@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0013', NULL, 'Santo André', 'SP', 'Cuidados de jardim, poda leve e manutenção de áreas verdes.', 4.7, FALSE FROM users WHERE email = 'beatriz.jardineira@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0014', NULL, 'São Paulo', 'SP', 'Reparos hidráulicos e manutenção de instalações residenciais.', 4.8, FALSE FROM users WHERE email = 'fernando.encanador@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0015', NULL, 'Guarulhos', 'SP', 'Pintura residencial cuidadosa, com preparação e proteção do ambiente.', 4.7, FALSE FROM users WHERE email = 'paulo.pintor@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0016', NULL, 'Osasco', 'SP', 'Montagem e desmontagem de móveis residenciais.', 4.8, FALSE FROM users WHERE email = 'camila.montadora@servicos.local'
UNION ALL
SELECT id, '(11) 90000-0017', NULL, 'Santo André', 'SP', 'Manicure em domicílio com horário marcado.', 4.9, FALSE FROM users WHERE email = 'daniela.manicure@servicos.local';

INSERT IGNORE INTO provider_subscriptions (id, provider_id, plan_id, status, starts_at, ends_at) VALUES
  (1, 3, 2, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

INSERT INTO provider_subscriptions (provider_id, plan_id, status, starts_at, ends_at)
SELECT u.id, 4, 'ATIVA', NOW(), NULL
FROM users u
WHERE u.email IN (
  'carolina.baba@servicos.local',
  'luciana.faxineira@servicos.local',
  'marcos.faztudo@servicos.local',
  'rafael.eletricista@servicos.local',
  'beatriz.jardineira@servicos.local',
  'fernando.encanador@servicos.local',
  'paulo.pintor@servicos.local',
  'camila.montadora@servicos.local',
  'daniela.manicure@servicos.local'
)
AND NOT EXISTS (
  SELECT 1 FROM provider_subscriptions ps WHERE ps.provider_id = u.id AND ps.status = 'ATIVA'
);

INSERT IGNORE INTO client_subscriptions (id, client_id, plan_id, status, starts_at, ends_at) VALUES
  (1, 2, 5, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY));

INSERT INTO client_subscriptions (client_id, plan_id, status, starts_at, ends_at)
SELECT u.id, 5, 'ATIVA', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY)
FROM users u
WHERE u.email IN (
  'mariana.cliente@servicos.local',
  'roberto.cliente@servicos.local',
  'ana.cliente@servicos.local'
)
AND NOT EXISTS (
  SELECT 1 FROM client_subscriptions cs WHERE cs.client_id = u.id AND cs.status = 'ATIVA'
);

INSERT IGNORE INTO provider_balances (provider_id, available_amount, pending_fee_amount) VALUES
  (3, 0.00, 0.00);

INSERT IGNORE INTO provider_balances (provider_id, available_amount, pending_fee_amount)
SELECT id, 0.00, 0.00 FROM users
WHERE email IN (
  'carolina.baba@servicos.local',
  'luciana.faxineira@servicos.local',
  'marcos.faztudo@servicos.local',
  'rafael.eletricista@servicos.local',
  'beatriz.jardineira@servicos.local',
  'fernando.encanador@servicos.local',
  'paulo.pintor@servicos.local',
  'camila.montadora@servicos.local',
  'daniela.manicure@servicos.local'
);

INSERT IGNORE INTO provider_payout_accounts (provider_id, payout_method, pix_key, holder_name, document) VALUES
  (3, 'PIX', 'prestador@servicos.local', 'Prestador Exemplo', '12345678901');

INSERT IGNORE INTO provider_payout_accounts (provider_id, payout_method, pix_key, holder_name, document)
SELECT id, 'PIX', email, name, NULL FROM users
WHERE email IN (
  'carolina.baba@servicos.local',
  'luciana.faxineira@servicos.local',
  'marcos.faztudo@servicos.local',
  'rafael.eletricista@servicos.local',
  'beatriz.jardineira@servicos.local',
  'fernando.encanador@servicos.local',
  'paulo.pintor@servicos.local',
  'camila.montadora@servicos.local',
  'daniela.manicure@servicos.local'
);

INSERT IGNORE INTO services (id, provider_id, category_id, title, description, price, duration_minutes, service_fee_rate, status) VALUES
  (1, 3, 1, 'Limpeza residencial completa', 'Limpeza geral de apartamento ou casa, incluindo cozinha, banheiros e áreas comuns.', 180.00, 240, NULL, 'ATIVO'),
  (2, 3, 5, 'Configuração de internet e dispositivos', 'Instalação e configuração de roteadores, impressoras, smart TVs e aplicativos.', 120.00, 90, NULL, 'ATIVO');

INSERT INTO services (provider_id, category_id, title, description, price, duration_minutes, service_fee_rate, status)
SELECT p.id, c.id, 'Babá por período', 'Acompanhamento e cuidado de crianças por até quatro horas, conforme rotina combinada com a família.', 200.00, 240, 20.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Cuidados infantis'
WHERE p.email = 'carolina.baba@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Babá por período')
UNION ALL
SELECT p.id, c.id, 'Faxineira residencial', 'Limpeza residencial de até quatro horas, com atividades definidas previamente com o cliente.', 250.00, 240, 25.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Limpeza'
WHERE p.email = 'luciana.faxineira@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Faxineira residencial')
UNION ALL
SELECT p.id, c.id, 'Faz-tudo residencial', 'Pequenos reparos e ajustes residenciais em um atendimento de até quatro horas.', 400.00, 240, 30.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Servicos gerais'
WHERE p.email = 'marcos.faztudo@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Faz-tudo residencial')
UNION ALL
SELECT p.id, c.id, 'Instalação e reparo elétrico', 'Serviços elétricos residenciais simples, mediante avaliação e agendamento.', 180.00, 120, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Eletrica'
WHERE p.email = 'rafael.eletricista@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Instalação e reparo elétrico')
UNION ALL
SELECT p.id, c.id, 'Manutenção de jardim', 'Manutenção básica de jardim, poda leve e organização de canteiros.', 160.00, 120, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Jardinagem'
WHERE p.email = 'beatriz.jardineira@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Manutenção de jardim')
UNION ALL
SELECT p.id, c.id, 'Reparo hidráulico residencial', 'Conserto de torneiras, sifões e pequenos vazamentos residenciais.', 220.00, 120, 12.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Encanamento'
WHERE p.email = 'fernando.encanador@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Reparo hidráulico residencial')
UNION ALL
SELECT p.id, c.id, 'Pintura de um cômodo', 'Pintura interna de um cômodo, incluindo preparação básica das superfícies.', 320.00, 240, 12.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Pintura e acabamento'
WHERE p.email = 'paulo.pintor@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Pintura de um cômodo')
UNION ALL
SELECT p.id, c.id, 'Montagem de móveis', 'Montagem de móveis residenciais conforme instruções do fabricante.', 180.00, 120, 12.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Servicos gerais'
WHERE p.email = 'camila.montadora@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Montagem de móveis')
UNION ALL
SELECT p.id, c.id, 'Manicure em domicílio', 'Manicure tradicional realizada em domicílio, com materiais individuais.', 90.00, 90, 12.00, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Beleza'
WHERE p.email = 'daniela.manicure@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Manicure em domicílio')
UNION ALL
SELECT p.id, c.id, 'Instalação de câmera Wi-Fi', 'Instalação e configuração de câmera de segurança conectada à rede sem fio.', 150.00, 90, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Tecnologia'
WHERE p.email = 'prestador@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Instalação de câmera Wi-Fi')
UNION ALL
SELECT p.id, c.id, 'Acompanhamento infantil noturno', 'Acompanhamento de crianças no período noturno, com rotina combinada previamente.', 280.00, 300, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Cuidados infantis'
WHERE p.email = 'carolina.baba@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Acompanhamento infantil noturno')
UNION ALL
SELECT p.id, c.id, 'Limpeza pós-obra', 'Limpeza detalhada após pequenas reformas, incluindo remoção de poeira e resíduos leves.', 380.00, 300, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Limpeza'
WHERE p.email = 'luciana.faxineira@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Limpeza pós-obra')
UNION ALL
SELECT p.id, c.id, 'Instalação de prateleiras', 'Instalação de prateleiras e suportes em paredes compatíveis, com alinhamento e fixação.', 160.00, 120, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Servicos gerais'
WHERE p.email = 'marcos.faztudo@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Instalação de prateleiras')
UNION ALL
SELECT p.id, c.id, 'Troca de chuveiro elétrico', 'Substituição de chuveiro elétrico e conferência básica das conexões existentes.', 140.00, 90, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Eletrica'
WHERE p.email = 'rafael.eletricista@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Troca de chuveiro elétrico')
UNION ALL
SELECT p.id, c.id, 'Plantio e organização de canteiro', 'Plantio de mudas e organização de canteiro residencial com orientação de cuidados.', 190.00, 120, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Jardinagem'
WHERE p.email = 'beatriz.jardineira@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Plantio e organização de canteiro')
UNION ALL
SELECT p.id, c.id, 'Instalação de torneira', 'Instalação ou substituição de torneira em ponto hidráulico existente.', 110.00, 60, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Encanamento'
WHERE p.email = 'fernando.encanador@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Instalação de torneira')
UNION ALL
SELECT p.id, c.id, 'Pintura de porta e rodapé', 'Pintura de porta e rodapés internos com preparação básica das superfícies.', 150.00, 120, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Pintura e acabamento'
WHERE p.email = 'paulo.pintor@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Pintura de porta e rodapé')
UNION ALL
SELECT p.id, c.id, 'Montagem de guarda-roupa', 'Montagem de guarda-roupa residencial conforme manual do fabricante.', 220.00, 180, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Servicos gerais'
WHERE p.email = 'camila.montadora@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Montagem de guarda-roupa')
UNION ALL
SELECT p.id, c.id, 'Pedicure em domicílio', 'Pedicure tradicional realizada em domicílio, com materiais individuais.', 110.00, 90, NULL, 'ATIVO'
FROM users p JOIN service_categories c ON c.name = 'Beleza'
WHERE p.email = 'daniela.manicure@servicos.local'
  AND NOT EXISTS (SELECT 1 FROM services s WHERE s.provider_id = p.id AND s.title = 'Pedicure em domicílio');
