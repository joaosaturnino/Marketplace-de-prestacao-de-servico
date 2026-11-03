USE prestáção_serviços;

INSERT IGNORE INTO plans (id, name, description, target_role, monthly_price, commission_rate, late_fee_rate, billing_due_days, max_services, max_requests_per_month, support_level, is_active) VALUES
  (1, 'Essencial', 'Para prestadores que estão começando e querem validar seus primeiros atendimentos.', 'PRESTADOR', 29.90, 15.00, 2.00, 3, 3, NULL, 'Suporte por email', TRUE),
  (2, 'Profissional', 'Plano recomendado para profissionais com agenda recorrente e maior exposicao na plataforma.', 'PRESTADOR', 79.90, 12.00, 2.00, 5, 15, NULL, 'Suporte prioritario', TRUE),
  (3, 'Premium', 'Para equipes e prestadores com alto volume, com menor taxa e limite ampliado.', 'PRESTADOR', 149.90, 8.00, 2.00, 7, 50, NULL, 'Atendimento consultivo', TRUE),
  (4, 'Gratuito Prestador', 'Plano gratuito para começar a vender com limite reduzido e taxa maior por contratação.', 'PRESTADOR', 0.00, 18.00, 0.00, 3, 1, NULL, 'Central de ajuda', TRUE),
  (5, 'Cliente Gratuito', 'Plano gratuito para contratar serviços essenciais pela plataforma.', 'CLIENTE', 0.00, 0.00, 0.00, 3, NULL, 3, 'Central de ajuda', TRUE),
  (6, 'Cliente Plus', 'Plano para clientes recorrentes com mais solicitações mensais e prioridade no suporte.', 'CLIENTE', 19.90, 0.00, 2.00, 5, NULL, 20, 'Suporte prioritario', TRUE),
  (7, 'Cliente Premium', 'Plano para clientes que contratam com frequencia e querem limite ampliado.', 'CLIENTE', 49.90, 0.00, 2.00, 7, NULL, NULL, 'Atendimento consultivo', TRUE);
