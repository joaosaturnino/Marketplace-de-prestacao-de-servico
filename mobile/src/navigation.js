export const roles = { CLIENTE: 'Cliente', PRESTADOR: 'Prestador', ADMIN: 'Administrador' };
export const startView = { CLIENTE: 'overview', PRESTADOR: 'overview', ADMIN: 'overview' };

export const nav = {
  CLIENTE: [
    ['overview', 'Resumo'],
    ['alerts', 'Alertas'],
    ['notifications', 'Notificações'],
    ['support', 'Suporte'],
    ['routine', 'Rotina'],
    ['budget', 'Gastos'],
    ['agenda', 'Agenda'],
    ['services', 'Buscar'],
    ['requests', 'Solicitações'],
    ['payments', 'Pagamentos'],
    ['boletos', 'Boletos'],
    ['plans', 'Planos'],
    ['security', 'Segurança'],
    ['profile', 'Perfil']
  ],
  PRESTADOR: [
    ['overview', 'Resumo'],
    ['alerts', 'Alertas'],
    ['notifications', 'Notificações'],
    ['support', 'Suporte'],
    ['goals', 'Metas'],
    ['pricing', 'Preços'],
    ['clients', 'Clientes'],
    ['services', 'Serviços'],
    ['requests', 'Solicitações'],
    ['finance', 'Financeiro'],
    ['boletos', 'Boletos'],
    ['payouts', 'Saques'],
    ['plans', 'Planos'],
    ['verification', 'Verificação'],
    ['reviews', 'Avaliações'],
    ['agenda', 'Agenda'],
    ['security', 'Segurança'],
    ['profile', 'Perfil']
  ],
  ADMIN: [
    ['overview', 'Resumo'],
    ['alerts', 'Alertas'],
    ['notifications', 'Notificações'],
    ['support', 'Suporte'],
    ['simulator', 'Simulador'],
    ['reports', 'Relatórios'],
    ['audit', 'Auditoria'],
    ['finance', 'Financeiro'],
    ['boletos', 'Boletos'],
    ['withdrawals', 'Saques'],
    ['plans', 'Planos'],
    ['verifications', 'Verificações'],
    ['users', 'Usuários'],
    ['categories', 'Categorias'],
    ['operations', 'Operação'],
    ['security', 'Segurança'],
    ['profile', 'Perfil']
  ]
};

export const bottomNav = {
  CLIENTE: [['overview', 'Resumo'], ['services', 'Buscar'], ['requests', 'Pedidos'], ['boletos', 'Boletos'], ['menu', 'Menu']],
  PRESTADOR: [['overview', 'Resumo'], ['requests', 'Pedidos'], ['finance', 'Financeiro'], ['agenda', 'Agenda'], ['menu', 'Menu']],
  ADMIN: [['overview', 'Resumo'], ['audit', 'Auditoria'], ['finance', 'Financeiro'], ['boletos', 'Boletos'], ['menu', 'Menu']]
};

export const menuGroups = {
  CLIENTE: [
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'services', 'requests', 'agenda']],
    ['Organização', ['routine', 'budget', 'payments', 'boletos', 'plans']],
    ['Conta', ['security', 'profile']]
  ],
  PRESTADOR: [
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'requests', 'agenda', 'services']],
    ['Crescimento', ['goals', 'pricing', 'clients', 'reviews']],
    ['Financeiro', ['finance', 'boletos', 'payouts', 'plans']],
    ['Conta', ['verification', 'security', 'profile']]
  ],
  ADMIN: [
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'audit', 'operations']],
    ['Gestão', ['simulator', 'reports', 'finance', 'boletos']],
    ['Administração', ['withdrawals', 'plans', 'verifications', 'users', 'categories']],
    ['Conta', ['security', 'profile']]
  ]
};

export const routeDetails = {
  overview: ['RS', 'Painel inicial e indicadores principais'],
  alerts: ['AL', 'Pendências importantes e ações recomendadas'],
  notifications: ['NT', 'Atualizações e avisos da sua conta'],
  support: ['SP', 'Chamados, respostas e atendimento da plataforma'],
  routine: ['RT', 'Checklist e pendências pessoais'],
  budget: ['GT', 'Gastos, totais e serviços pagos'],
  agenda: ['AG', 'Linha do tempo de atendimentos'],
  services: ['SV', 'Catalogo, cadastro e serviços ativos'],
  requests: ['PD', 'Solicitações e status de atendimento'],
  payments: ['PG', 'Formas de pagamento e confirmações'],
  boletos: ['BL', 'Cobranças por boleto'],
  plans: ['PL', 'Planos, limites e assinaturas'],
  verification: ['VF', 'Envio de dados para análise cadastral'],
  verifications: ['VF', 'Análise documental de prestadores'],
  security: ['SG', 'Senha, acessos e verificações de segurança'],
  profile: ['PF', 'Dados da conta e perfil'],
  goals: ['MT', 'Metas comerciais e progresso'],
  pricing: ['PR', 'Análise de preços e demanda'],
  clients: ['CL', 'Carteira e recorrência de clientes'],
  finance: ['FN', 'Taxas, repasses e transações'],
  payouts: ['SQ', 'Conta bancária e retiradas'],
  reviews: ['AV', 'Avaliações recebidas'],
  simulator: ['SM', 'Projecoes comerciais'],
  reports: ['RL', 'Bases e relatórios gerenciais'],
  audit: ['AD', 'Riscos e inconsistencias'],
  withdrawals: ['SQ', 'Saques de prestadores'],
  users: ['US', 'Usuários da plataforma'],
  categories: ['CT', 'Categorias de serviços'],
  operations: ['OP', 'Operação e solicitações'],
  menu: ['MN', 'Todas as areas do aplicativo']
};

export const routeIcons = {
  overview: 'dashboard',
  alerts: 'alert',
  notifications: 'alert',
  support: 'chat',
  routine: 'checklist',
  budget: 'wallet',
  agenda: 'calendar',
  services: 'search',
  requests: 'list',
  payments: 'card',
  boletos: 'receipt',
  plans: 'shield',
  verification: 'shield',
  verifications: 'shield',
  security: 'shield',
  profile: 'user',
  goals: 'target',
  pricing: 'tag',
  clients: 'users',
  finance: 'wallet',
  payouts: 'cash',
  reviews: 'star',
  simulator: 'spark',
  reports: 'report',
  audit: 'shield',
  withdrawals: 'cash',
  users: 'users',
  categories: 'tag',
  operations: 'list',
  menu: 'menu'
};
