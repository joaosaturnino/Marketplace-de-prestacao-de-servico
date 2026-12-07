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
    ['service-center', 'Atendimentos'],
    ['addresses', 'Endereços'],
    ['services', 'Buscar'],
    ['providers', 'Profissionais'],
    ['requests', 'Solicitações'],
    ['payments', 'Pagamentos'],
    ['boletos', 'Boletos'],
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
    ['portfolio', 'Portfólio'],
    ['requests', 'Solicitações'],
    ['finance', 'Financeiro'],
    ['boletos', 'Boletos'],
    ['payouts', 'Saques'],
    ['verification', 'Verificação'],
    ['reviews', 'Avaliações'],
    ['agenda', 'Agenda'],
    ['service-center', 'Atendimentos'],
    ['availability', 'Disponibilidade'],
    ['security', 'Segurança'],
    ['profile', 'Perfil']
  ],
  ADMIN: [
    ['overview', 'Resumo'],
    ['alerts', 'Alertas'],
    ['notifications', 'Notificações'],
    ['support', 'Suporte'],
    ['simulator', 'Simulador'],
    ['promotions', 'Cupons'],
    ['reports', 'Relatórios'],
    ['audit', 'Auditoria'],
    ['finance', 'Financeiro'],
    ['boletos', 'Boletos'],
    ['withdrawals', 'Saques'],
    ['verifications', 'Verificações'],
    ['users', 'Usuários'],
    ['categories', 'Categorias'],
    ['settings', 'Configurações'],
    ['operations', 'Operação'],
    ['service-center', 'Mediação'],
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
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'services', 'providers', 'requests', 'agenda', 'service-center', 'addresses']],
    ['Organização', ['routine', 'budget', 'payments', 'boletos']],
    ['Conta', ['security', 'profile']]
  ],
  PRESTADOR: [
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'requests', 'agenda', 'service-center', 'availability', 'services', 'portfolio']],
    ['Crescimento', ['goals', 'pricing', 'clients', 'reviews']],
    ['Financeiro', ['finance', 'boletos', 'payouts']],
    ['Conta', ['verification', 'security', 'profile']]
  ],
  ADMIN: [
    ['Principal', ['overview', 'alerts', 'notifications', 'support', 'audit', 'operations', 'service-center']],
    ['Gestão', ['simulator', 'promotions', 'reports', 'finance', 'boletos']],
    ['Administração', ['withdrawals', 'verifications', 'users', 'categories', 'settings']],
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
  addresses: ['EN', 'Locais salvos para contratação'],
  availability: ['DP', 'Dias e horários de atendimento'],
  services: ['SV', 'Catálogo, cadastro e serviços ativos'],
  providers: ['PF', 'Perfis, avaliações e favoritos'],
  portfolio: ['PT', 'Trabalhos exibidos no perfil público'],
  requests: ['PD', 'Solicitações e status de atendimento'],
  payments: ['PG', 'Formas de pagamento e confirmações'],
  boletos: ['BL', 'Cobranças por boleto'],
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
  simulator: ['SM', 'Projeções comerciais'],
  promotions: ['CP', 'Cupons, descontos e campanhas comerciais'],
  reports: ['RL', 'Bases e relatórios gerenciais'],
  audit: ['AD', 'Riscos e inconsistências'],
  withdrawals: ['SQ', 'Saques de prestadores'],
  users: ['US', 'Usuários da plataforma'],
  categories: ['CT', 'Categorias de serviços'],
  settings: ['CF', 'Parâmetros operacionais da plataforma'],
  operations: ['OP', 'Operação e solicitações'],
  'service-center': ['MD', 'Reagendamentos e contestações'],
  menu: ['MN', 'Todas as áreas do aplicativo']
};

export const routeIcons = {
  overview: 'dashboard',
  alerts: 'alert',
  notifications: 'alert',
  support: 'chat',
  routine: 'checklist',
  budget: 'wallet',
  agenda: 'calendar',
  addresses: 'location',
  availability: 'calendar',
  services: 'search',
  providers: 'users',
  portfolio: 'report',
  requests: 'list',
  payments: 'card',
  boletos: 'receipt',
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
  promotions: 'tag',
  reports: 'report',
  audit: 'shield',
  withdrawals: 'cash',
  users: 'users',
  categories: 'tag',
  settings: 'settings',
  operations: 'list',
  'service-center': 'calendar',
  menu: 'menu'
};
