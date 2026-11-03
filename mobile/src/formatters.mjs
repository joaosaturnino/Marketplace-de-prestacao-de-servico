const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function brl(value) {
  return money.format(Number(value || 0));
}

export function when(value) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function labelStatus(value) {
  return {
    SOLICITADO: 'Solicitado', ACEITO: 'Aceito', EM_ANDAMENTO: 'Em andamento', CONCLUIDO: 'Concluído', CANCELADO: 'Cancelado',
    PENDENTE: 'Pendente', PAGO: 'Pago', ESTORNADO: 'Estornado', ATIVO: 'Ativo', PAUSADO: 'Pausado', PROCESSANDO: 'Processando', APROVADO: 'Aprovado', RECUSADO: 'Recusado',
    ABERTO: 'Aberto', EM_ANALISE: 'Em análise', RESPONDIDO: 'Respondido', FECHADO: 'Fechado'
  }[value] || value || 'Não informado';
}

export function securityEventLabel(value) {
  return {
    AUTH_REGISTER: 'Cadastro realizado', AUTH_REGISTER_DUPLICATE_EMAIL: 'Cadastro duplicado', AUTH_LOGIN_SUCCESS: 'Login realizado', AUTH_LOGIN_FAILED: 'Login inválido', AUTH_LOGIN_UNKNOWN_EMAIL: 'Email desconhecido', AUTH_LOGIN_LOCKED: 'Conta bloqueada', AUTH_LOGIN_LOCKED_BY_FAILURES: 'Bloqueio por tentativas', AUTH_LOGIN_BLOCKED_USER: 'Usuário bloqueado', AUTH_TWO_FACTOR_REQUIRED: 'Segundo fator solicitado', AUTH_TWO_FACTOR_FAILED: 'Código 2FA inválido', PROFILE_UPDATED: 'Perfil atualizado', SECURITY_PASSWORD_CHANGE_FAILED: 'Falha ao trocar senha', SECURITY_PASSWORD_CHANGED: 'Senha alterada', SECURITY_SESSION_REVOKED: 'Sessão encerrada', SECURITY_OTHER_SESSIONS_REVOKED: 'Outras sessões encerradas', SECURITY_TWO_FACTOR_SETUP_STARTED: 'Configuração 2FA iniciada', SECURITY_TWO_FACTOR_ENABLE_FAILED: 'Falha ao ativar 2FA', SECURITY_TWO_FACTOR_ENABLED: '2FA ativado', SECURITY_TWO_FACTOR_DISABLED: '2FA desativado', ADMIN_USER_STATUS_CHANGED: 'Status de usuário alterado', ADMIN_PROVIDER_VERIFICATION_CHANGED: 'Verificação alterada', ADMIN_PROVIDER_SERVICE_FEE_CHANGED: 'Taxa de serviço alterada', ADMIN_SERVICE_FEE_CHANGED: 'Taxa específica de serviço alterada', ADMIN_PLAN_CREATED: 'Plano criado', ADMIN_PLAN_UPDATED: 'Plano atualizado', ADMIN_CATEGORY_CREATED: 'Categoria criada', ADMIN_CATEGORY_UPDATED: 'Categoria atualizada', ADMIN_WITHDRAWAL_STATUS_CHANGED: 'Saque alterado', ADMIN_PLAN_BILLING_STATUS_CHANGED: 'Boleto alterado', ADMIN_PLAN_BILLING_RULES_CHANGED: 'Regra de boleto alterada'
  }[value] || value || 'Evento';
}

export function payLabel(value) {
  return { PIX: 'PIX', BOLETO: 'Boleto', CARTAO_CREDITO: 'Crédito', CARTAO_DEBITO: 'Débito', DINHEIRO: 'Dinheiro', CONTA_BANCARIA: 'Conta bancária' }[value] || value || 'Não informado';
}

export function valueOr(value, fallback = 'Não informado') {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}
