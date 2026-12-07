import { brl } from './formatters.mjs';

export function buildMobileAlerts(data, role, now = Date.now()) {
  const requests = data.requests || [];
  const services = data.services || [];
  const users = data.users || [];
  const withdrawals = data.withdrawals || [];
  const billings = (data.requests || []).filter((item) => item.payment_method === 'BOLETO');
  const openStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'];
  const overdueRequests = requests.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() < now && openStatuses.includes(item.status));
  const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
  const overdueBillings = billings.filter((item) => item.due_date && new Date(item.due_date).getTime() < now && (item.status || item.payment_status) === 'PENDENTE');

  if (role === 'CLIENTE') {
    return [
      ['Agenda', overdueRequests.length, 'Atendimentos atrasados', 'Revise solicitações abertas que passaram da data agendada.', 'agenda'],
      ['Financeiro', pendingPayments.length + overdueBillings.length, 'Pagamentos pendentes', 'Confira boletos e pagamentos de serviços.', 'boletos'],
      ['Pedidos', requests.filter((item) => openStatuses.includes(item.status)).length, 'Solicitações em andamento', 'Acompanhe status e próximos passos.', 'requests']
    ];
  }
  if (role === 'PRESTADOR') {
    const waitingRequests = requests.filter((item) => item.status === 'SOLICITADO');
    const pausedServices = services.filter((item) => item.status === 'PAUSADO');
    const pendingFee = Number(data.payouts?.balance?.pending_fee_amount || 0);
    return [
      ['Pedidos', waitingRequests.length, 'Pedidos aguardando resposta', 'Aceite ou acompanhe novas solicitações.', 'requests'],
      ['Serviços', pausedServices.length, 'Serviços pausados', 'Ative ofertas importantes para aparecer no catálogo.', 'services'],
      ['Financeiro', pendingFee ? 1 : 0, 'Taxas pendentes', pendingFee ? `${brl(pendingFee)} em taxas aguardam compensação.` : 'Nenhuma taxa pendente.', 'finance']
    ];
  }
  const missingProfiles = users.filter((item) => !item.phone || !item.city || !item.state);
  const pendingWithdrawals = withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status));
  return [
    ['Operação', overdueRequests.length, 'Atendimentos atrasados', 'Solicitações abertas que passaram da data agendada.', 'operations'],
    ['Boletos', overdueBillings.length, 'Boletos vencidos', 'Cobranças de serviços precisam de regularização.', 'boletos'],
    ['Usuários', missingProfiles.length, 'Perfis incompletos', 'Contas sem telefone, cidade ou estado.', 'users'],
    ['Saques', pendingWithdrawals.length, 'Saques em fila', 'Solicitações aguardando processamento.', 'withdrawals']
  ];
}
