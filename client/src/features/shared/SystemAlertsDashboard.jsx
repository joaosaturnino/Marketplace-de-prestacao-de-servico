import { Bell } from 'lucide-react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { isBoletoOverdue } from '../../utils/commerce.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function SystemAlertsDashboard({ role, requests = [], services = [], users = [], withdrawals = [], planBilling = [], planInfo = {}, payoutInfo = {}, onNavigate }) {
  const alerts = buildSystemAlerts({ role, requests, services, users, withdrawals, planBilling, planInfo, payoutInfo });
  const criticalCount = alerts.filter((alert) => alert.tone === 'danger').length;
  const warningCount = alerts.filter((alert) => alert.tone === 'warning').length;
  const okCount = alerts.filter((alert) => alert.tone === 'success').length;

  return (
    <section className="alerts-page">
      <section className="section active-section alerts-hero">
        <div>
          <span className="eyebrow"><Bell size={16} /> Central de alertas</span>
          <h2>{criticalCount ? `${criticalCount} prioridade(s) alta(s)` : warningCount ? `${warningCount} ponto(s) de atenção` : 'Tudo sob controle'}</h2>
          <p>Alertas calculados automaticamente a partir de pagamentos, agenda, boletos, planos e dados cadastrais.</p>
        </div>
        <div className="alerts-summary">
          <article><strong>{criticalCount}</strong><span>Críticos</span></article>
          <article><strong>{warningCount}</strong><span>Atenção</span></article>
          <article><strong>{okCount}</strong><span>OK</span></article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Fila de ações recomendadas</h2>
            <p>Abra a tela relacionada para resolver rapidamente cada item.</p>
          </div>
        </div>
        <div className="alerts-list">
          {alerts.map((alert) => (
            <article className={`alert-card alert-${alert.tone}`} key={alert.title}>
              <div>
                <StatusBadge value={alert.status} />
                <span>{alert.area}</span>
              </div>
              <strong>{alert.title}</strong>
              <p>{alert.detail}</p>
              <button type="button" onClick={() => onNavigate(alert.view)}>Resolver</button>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

export function buildSystemAlerts({ role, requests = [], services = [], users = [], withdrawals = [], planBilling = [], planInfo = {}, payoutInfo = {} }) {
  const openStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'];
  const pendingRequests = requests.filter((request) => openStatuses.includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const overdueRequests = requests.filter((request) => (
    request.scheduled_at
    && new Date(request.scheduled_at).getTime() < Date.now()
    && openStatuses.includes(request.status)
  ));
  const pendingPlanBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');

  if (role === 'CLIENTE') {
    return [
      {
        area: 'Agenda',
        title: overdueRequests.length ? `${overdueRequests.length} atendimento(s) atrasado(s)` : 'Agenda sem atrasos',
        detail: overdueRequests.length ? 'Revise solicitações abertas que já passaram da data combinada.' : 'Seus atendimentos agendados estão dentro do prazo.',
        status: overdueRequests.length ? 'PENDENTE' : 'ATIVO',
        tone: overdueRequests.length ? 'warning' : 'success',
        view: 'agenda'
      },
      {
        area: 'Financeiro',
        title: pendingPayments.length + pendingPlanBillings.length ? 'Pagamentos aguardando ação' : 'Pagamentos em dia',
        detail: `${pendingPayments.length} pagamento(s) de serviço e ${pendingPlanBillings.length} boleto(s) de plano pendente(s).`,
        status: pendingPayments.length + pendingPlanBillings.length ? 'PENDENTE' : 'PAGO',
        tone: pendingPayments.length + pendingPlanBillings.length ? 'danger' : 'success',
        view: 'boletos'
      },
      {
        area: 'Contratações',
        title: pendingRequests.length ? 'Solicitações em andamento' : 'Nenhum pedido em aberto',
        detail: pendingRequests.length ? 'Acompanhe status, converse com o prestador e confirme próximos passos.' : 'Você pode buscar novos serviços quando precisar.',
        status: pendingRequests.length ? 'EM_ANDAMENTO' : 'ATIVO',
        tone: pendingRequests.length ? 'warning' : 'success',
        view: pendingRequests.length ? 'requests' : 'services'
      }
    ];
  }

  if (role === 'PRESTADOR') {
    const waitingAcceptance = requests.filter((request) => request.status === 'SOLICITADO');
    const pausedServices = services.filter((service) => service.status === 'PAUSADO');
    const pendingFee = Number(payoutInfo.balance?.pending_fee_amount || 0);
    return [
      {
        area: 'Pedidos',
        title: waitingAcceptance.length ? `${waitingAcceptance.length} pedido(s) aguardando resposta` : 'Nenhum pedido novo pendente',
        detail: waitingAcceptance.length ? 'Responda rapidamente para melhorar conversão e experiência do cliente.' : 'Sua fila de novos pedidos está controlada.',
        status: waitingAcceptance.length ? 'PENDENTE' : 'ATIVO',
        tone: waitingAcceptance.length ? 'danger' : 'success',
        view: 'requests'
      },
      {
        area: 'Serviços',
        title: pausedServices.length ? 'Serviços pausados' : 'Serviços ativos disponíveis',
        detail: pausedServices.length ? `${pausedServices.length} serviço(s) não aparecem como oferta ativa no catálogo.` : 'Sua vitrine está pronta para receber clientes.',
        status: pausedServices.length ? 'PAUSADO' : 'ATIVO',
        tone: pausedServices.length ? 'warning' : 'success',
        view: 'services'
      },
      {
        area: 'Financeiro',
        title: pendingFee ? 'Taxa pendente de dinheiro' : 'Taxas sem pendência',
        detail: pendingFee ? `${currency.format(pendingFee)} em taxas ainda precisam ser compensadas no saldo.` : 'Não há taxas pendentes no saldo do prestador.',
        status: pendingFee ? 'PENDENTE' : 'PAGO',
        tone: pendingFee ? 'warning' : 'success',
        view: 'finance'
      }
    ];
  }

  const overdueBillings = planBilling.filter((billing) => isBoletoOverdue({ ...billing, boletoStatus: billing.status }));
  const missingProfileUsers = users.filter((user) => !user.phone || !user.city || !user.state);
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  return [
    {
      area: 'Operação',
      title: overdueRequests.length ? 'Atendimentos atrasados' : 'Operação sem atrasos',
      detail: `${overdueRequests.length} solicitações abertas passaram da data agendada.`,
      status: overdueRequests.length ? 'PENDENTE' : 'ATIVO',
      tone: overdueRequests.length ? 'danger' : 'success',
      view: 'operations'
    },
    {
      area: 'Boletos',
      title: overdueBillings.length ? 'Boletos de plano vencidos' : 'Boletos controlados',
      detail: `${overdueBillings.length} cobrança(s) de assinatura precisam de regularização.`,
      status: overdueBillings.length ? 'VENCIDO' : 'ATIVO',
      tone: overdueBillings.length ? 'danger' : 'success',
      view: 'boletos'
    },
    {
      area: 'Usuários',
      title: missingProfileUsers.length ? 'Perfis incompletos' : 'Cadastros completos',
      detail: `${missingProfileUsers.length} usuário(s) sem telefone, cidade ou estado.`,
      status: missingProfileUsers.length ? 'PENDENTE' : 'ATIVO',
      tone: missingProfileUsers.length ? 'warning' : 'success',
      view: 'users'
    },
    {
      area: 'Saques',
      title: pendingWithdrawals.length ? 'Saques em fila' : 'Nenhum saque pendente',
      detail: `${pendingWithdrawals.length} solicitações aguardam processamento.`,
      status: pendingWithdrawals.length ? 'PROCESSANDO' : 'ATIVO',
      tone: pendingWithdrawals.length ? 'warning' : 'success',
      view: 'withdrawals'
    }
  ];
}
