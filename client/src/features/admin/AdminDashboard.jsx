import {
  Banknote,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  LayoutDashboard,
  MessageSquareText,
  Percent,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Tags,
  UsersRound,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardSkeleton } from '../../components/DashboardSkeleton.jsx';
import { DashboardPageHeader, MessageBanner, MetricGrid, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { BoletoDashboard } from '../client/ClientBillingDashboards.jsx';
import { SupportDashboard } from '../support/SupportDashboard.jsx';
import { SystemAlertsDashboard } from '../shared/SystemAlertsDashboard.jsx';
import { AdminAuditDashboard } from './AdminAuditDashboard.jsx';
import { AdminCategoriesDashboard } from './AdminCategoriesDashboard.jsx';
import { AdminPlansDashboard } from './AdminPlansDashboard.jsx';
import { AdminReportsDashboard } from './AdminReportsDashboard.jsx';
import { AdminUsersDashboard } from './AdminUsersDashboard.jsx';
import { AdminWithdrawalsDashboard } from './AdminWithdrawalsDashboard.jsx';
import { FinanceDashboard } from './FinanceDashboard.jsx';
import { uniqueById } from '../../utils/collections.js';
import { buildPartialLoadMessage, hasResource, loadResourceGroup } from '../../utils/resources.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function AdminDashboard({ view, onNavigate }) {
  const [overview, setOverview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [planBilling, setPlanBilling] = useState([]);
  const [planSummary, setPlanSummary] = useState({ plans: [], totals: { active_subscriptions: 0, monthly_recurring_revenue: 0, active_plans: 0 } });
  const [message, setMessage] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function load() {
    const { data, failures } = await loadResourceGroup([
      { key: 'overview', label: 'resumo', request: api('/admin/overview') },
      { key: 'requests', label: 'solicitações', request: api('/admin/requests') },
      { key: 'transactions', label: 'transações', request: api('/admin/transactions') },
      { key: 'withdrawals', label: 'saques', request: api('/admin/withdrawals') },
      { key: 'plans', label: 'planos', request: api('/plans/admin/summary') },
      { key: 'billing', label: 'cobranças', request: api('/admin/plan-billing') },
      { key: 'users', label: 'usuários', request: api('/admin/users') },
      { key: 'categories', label: 'categorias', request: api('/categories') }
    ]);
    if (hasResource(data, 'overview')) setOverview(data.overview);
    if (hasResource(data, 'requests')) setRequests(uniqueById(data.requests));
    if (hasResource(data, 'transactions')) setTransactions(data.transactions);
    if (hasResource(data, 'withdrawals')) setWithdrawals(data.withdrawals);
    if (hasResource(data, 'plans')) setPlanSummary(data.plans);
    if (hasResource(data, 'billing')) setPlanBilling(data.billing);
    if (hasResource(data, 'users')) setUsers(data.users);
    if (hasResource(data, 'categories')) setCategories(data.categories);
    if (failures.length) setMessage(buildPartialLoadMessage(failures));
    setLastUpdated(new Date());
  }

  async function refreshDashboard() {
    setRefreshing(true);
    setMessage('');
    try {
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load()
      .catch((error) => setMessage(error.message))
      .finally(() => setInitialLoading(false));
  }, []);

  async function confirmPayment(id) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/pay`, { method: 'PATCH' });
      setMessage(result.message || 'Pagamento confirmado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateUserStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Status do usuário atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  }

  async function updateProviderVerification(id, isVerified) {
    setMessage('');

    try {
      await api(`/admin/providers/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified })
      });
      setMessage('Verificação do prestador atualizada.');
      await load();
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  }

  async function updateProviderServiceFee(id, serviceFeeRate) {
    setMessage('');

    try {
      const result = await api(`/admin/providers/${id}/service-fee`, {
        method: 'PATCH',
        body: JSON.stringify({ serviceFeeRate })
      });
      setMessage(result.message || 'Taxa de serviço atualizada.');
      await load();
      return result;
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  }

  async function updateWithdrawalStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/withdrawals/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Saque atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updatePlanBillingStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/plan-billing/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Boleto de plano atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const metrics = useMemo(() => {
    if (!overview) return [];
    return [
      { label: 'Clientes', value: overview.users.clients || 0, detail: 'contas cadastradas', icon: UsersRound },
      { label: 'Prestadores', value: overview.users.providers || 0, detail: 'profissionais na base', icon: BriefcaseBusiness },
      { label: 'Volume bruto', value: currency.format(overview.requests.gross_volume || 0), detail: 'movimentado na plataforma', icon: Banknote },
      { label: 'Descontos promocionais', value: currency.format(overview.requests.promotional_discounts || 0), detail: 'incentivos concedidos', icon: Percent },
      { label: 'Receita plataforma', value: currency.format(overview.requests.platform_revenue || 0), detail: 'taxas acumuladas', icon: CheckCircle2 },
      { label: 'Receita mensal planos', value: currency.format(planSummary.totals.monthly_recurring_revenue || 0), detail: 'recorrência estimada', icon: ShieldCheck },
      { label: 'Avaliação média', value: overview.quality?.average_rating ? Number(overview.quality.average_rating).toFixed(1) : '-', detail: 'de 5 pontos', icon: Star },
      { label: 'Pagamentos pendentes', value: overview.payments.pending || 0, detail: 'aguardando conciliação', icon: CreditCard },
      { label: 'Saques em aberto', value: withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status)).length, detail: 'aguardando ação', icon: Banknote }
    ];
  }, [overview, planSummary, withdrawals]);
  const financeTotals = useMemo(() => {
    const gross = requests.reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const platform = requests.reduce((total, request) => total + Number(request.platform_fee || 0), 0);
    const payable = requests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const paid = requests
      .filter((request) => request.payment_status === 'PAGO')
      .reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const pending = requests
      .filter((request) => request.payment_status !== 'PAGO')
      .reduce((total, request) => total + Number(request.total_amount || 0), 0);

    return {
      gross,
      platform,
      payable,
      paid,
      pending,
      paidCount: requests.filter((request) => request.payment_status === 'PAGO').length,
      pendingCount: requests.filter((request) => request.payment_status !== 'PAGO').length
    };
  }, [requests]);
  const headers = {
    overview: {
      eyebrow: 'Administração',
      title: 'Visão geral do sistema',
      description: 'Acompanhe usuários, demanda, pagamentos pendentes e desempenho financeiro.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas da plataforma',
      title: 'Centro de prioridades',
      description: 'Concentre riscos operacionais, financeiros e cadastrais em uma fila única de ação.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Chamados da plataforma',
      description: 'Acompanhe demandas de clientes e prestadores, responda e organize prioridades.',
      icon: MessageSquareText
    },
    simulator: {
      eyebrow: 'Simulador gerencial',
      title: 'Projete crescimento e receita',
      description: 'Estime MRR, volume bruto e impacto comercial antes de ajustar campanhas e planos.',
      icon: Sparkles
    },
    reports: {
      eyebrow: 'Relatórios',
      title: 'Exporte dados gerenciais',
      description: 'Baixe bases operacionais em CSV e acompanhe os principais volumes administrativos.',
      icon: Download
    },
    audit: {
      eyebrow: 'Auditoria operacional',
      title: 'Verifique riscos e inconsistências',
      description: 'Encontre atendimentos parados, pagamentos pendentes, usuários incompletos e alertas de controle.',
      icon: ShieldCheck
    },
    finance: {
      eyebrow: 'Financeiro',
      title: 'Pagamentos, taxas e repasses',
      description: 'Controle entradas, taxa da plataforma e valores a repassar aos prestadores.',
      icon: WalletCards
    },
    withdrawals: {
      eyebrow: 'Saques',
      title: 'Aprovação e acompanhamento de saques',
      description: 'Valide contas de recebimento, acompanhe valores solicitados e finalize repasses aos prestadores.',
      icon: Banknote
    },
    operations: {
      eyebrow: 'Operação',
      title: 'Solicitações da plataforma',
      description: 'Monitore contratações, clientes, prestadores e status operacional dos serviços.',
      icon: ClipboardList
    },
    users: {
      eyebrow: 'Usuários e prestadores',
      title: 'Controle de acesso e verificação',
      description: 'Gerencie clientes, prestadores, bloqueios, verificação profissional e indicadores por usuário.',
      icon: UsersRound
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Cobranças por boleto',
      description: 'Concilie boletos de serviços e assinaturas, confirmando ou cancelando pendências.',
      icon: ReceiptText
    },
    categories: {
      eyebrow: 'Catálogo',
      title: 'Categorias de serviços',
      description: 'Organize o catálogo para facilitar busca, cadastro e operação comercial.',
      icon: Tags
    },
    plans: {
      eyebrow: 'Planos comerciais',
      title: 'Planos, assinaturas e receita recorrente',
      description: 'Gerencie os planos do marketplace, acompanhe assinantes ativos e receita mensal prevista.',
      icon: ShieldCheck
    }
  };
  const header = headers[view] || headers.overview;
  const HeaderIcon = header.icon;

  if (initialLoading) return <DashboardSkeleton label="Carregando administração" />;

  return (
    <>
      <DashboardPageHeader
        icon={HeaderIcon}
        eyebrow={header.eyebrow}
        title={header.title}
        description={header.description}
        lastUpdated={lastUpdated}
        refreshing={refreshing}
        onRefresh={refreshDashboard}
      />

      <MessageBanner message={message} />

      <MetricGrid metrics={metrics} />

      {view === 'overview' && (
        <section className="section active-section">
          <AdminOverviewInsights overview={overview} requests={requests} withdrawals={withdrawals} planSummary={planSummary} />
          <AdminAttentionCenter
            requests={requests}
            users={users}
            withdrawals={withdrawals}
            planBilling={planBilling}
            onNavigate={onNavigate}
          />
          <DataTable rows={requests.slice(0, 6)} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'total_amount']} />
        </section>
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard
          role="ADMIN"
          requests={requests}
          users={users}
          withdrawals={withdrawals}
          planBilling={planBilling}
          onNavigate={onNavigate}
        />
      )}

      {view === 'support' && (
        <SupportDashboard admin />
      )}

      {view === 'simulator' && (
        <AdminGrowthSimulator overview={overview} planSummary={planSummary} />
      )}

      {view === 'reports' && (
        <AdminReportsDashboard
          users={users}
          requests={requests}
          transactions={transactions}
          withdrawals={withdrawals}
          planBilling={planBilling}
          planSummary={planSummary}
        />
      )}

      {view === 'audit' && (
        <AdminAuditDashboard
          users={users}
          requests={requests}
          withdrawals={withdrawals}
          planBilling={planBilling}
          onNavigate={onNavigate}
        />
      )}

      {view === 'finance' && (
        <FinanceDashboard
          requests={requests}
          transactions={transactions}
          totals={financeTotals}
          onConfirmPayment={confirmPayment}
        />
      )}

      {view === 'boletos' && (
        <BoletoDashboard
          requests={requests}
          billings={planBilling}
          admin
          onConfirmPayment={confirmPayment}
          onBillingStatusChange={updatePlanBillingStatus}
        />
      )}

      {view === 'withdrawals' && (
        <AdminWithdrawalsDashboard withdrawals={withdrawals} onStatusChange={updateWithdrawalStatus} />
      )}

      {view === 'operations' && (
        <section className="section active-section">
          <DataTable rows={requests} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'total_amount']} />
        </section>
      )}

      {view === 'plans' && (
        <AdminPlansDashboard planSummary={planSummary} onChanged={load} />
      )}

      {view === 'users' && (
        <AdminUsersDashboard
          users={users}
          onStatusChange={updateUserStatus}
          onVerificationChange={updateProviderVerification}
          onServiceFeeChange={updateProviderServiceFee}
        />
      )}

      {view === 'categories' && (
        <AdminCategoriesDashboard categories={categories} onChanged={load} />
      )}
    </>
  );
}

export function AdminOverviewInsights({ overview, requests, withdrawals, planSummary }) {
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const openRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const overdueWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const totalRequests = Number(overview?.requests?.total_requests || requests.length || 0);
  const completedRequests = Number(overview?.requests?.completed_requests || requests.filter((request) => request.status === 'CONCLUIDO').length);
  const completionRate = totalRequests > 0 ? Math.round((completedRequests / totalRequests) * 100) : 0;

  const insights = [
    {
      label: 'Operação em aberto',
      value: openRequests.length,
      detail: `${completionRate}% de conclusão geral`,
      tone: openRequests.length ? 'warning' : 'success'
    },
    {
      label: 'Pagamentos pendentes',
      value: pendingPayments.length,
      detail: currency.format(pendingPayments.reduce((total, request) => total + Number(request.total_amount || 0), 0)),
      tone: pendingPayments.length ? 'warning' : 'success'
    },
    {
      label: 'Saques aguardando',
      value: overdueWithdrawals.length,
      detail: currency.format(overdueWithdrawals.reduce((total, withdrawal) => total + Number(withdrawal.amount || 0), 0)),
      tone: overdueWithdrawals.length ? 'warning' : 'success'
    },
    {
      label: 'MRR de planos',
      value: currency.format(planSummary?.totals?.monthly_recurring_revenue || 0),
      detail: `${planSummary?.totals?.active_subscriptions || 0} assinaturas ativas`,
      tone: 'neutral'
    }
  ];

  return (
    <section className="insight-grid" aria-label="Resumo operacional">
      {insights.map((item) => (
        <article className={`insight-card insight-${item.tone}`} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.detail}</small>
        </article>
      ))}
    </section>
  );
}

export function AdminAttentionCenter({ requests, users, withdrawals, planBilling, onNavigate }) {
  const pendingRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const blockedUsers = users.filter((user) => user.status === 'BLOQUEADO');
  const unverifiedProviders = users.filter((user) => user.role === 'PRESTADOR' && !user.is_verified);
  const overduePlanBillings = planBilling.filter((billing) => isBoletoOverdue({ ...billing, boletoStatus: billing.status }));
  const items = [
    {
      label: 'Operação',
      title: pendingRequests.length ? 'Atendimentos em andamento' : 'Fluxo operacional normal',
      detail: `${pendingRequests.length} solicitações abertas`,
      status: pendingRequests.length ? 'PENDENTE' : 'ATIVO',
      view: 'operations'
    },
    {
      label: 'Financeiro',
      title: pendingPayments.length ? 'Pagamentos esperando confirmação' : 'Pagamentos conciliados',
      detail: `${pendingPayments.length} pagamento(s) pendentes`,
      status: pendingPayments.length ? 'PENDENTE' : 'PAGO',
      view: 'finance'
    },
    {
      label: 'Boletos',
      title: overduePlanBillings.length ? 'Boletos de planos vencidos' : 'Sem boleto de plano vencido',
      detail: `${overduePlanBillings.length} boletos vencidos`,
      status: overduePlanBillings.length ? 'VENCIDO' : 'ATIVO',
      view: 'boletos'
    },
    {
      label: 'Saques',
      title: pendingWithdrawals.length ? 'Saques aguardando análise' : 'Sem saque em aberto',
      detail: `${pendingWithdrawals.length} solicitações`,
      status: pendingWithdrawals.length ? 'PENDENTE' : 'PAGO',
      view: 'withdrawals'
    },
    {
      label: 'Usuários',
      title: blockedUsers.length ? 'Usuários bloqueados' : 'Usuários sem bloqueio ativo',
      detail: `${blockedUsers.length} usuários bloqueados`,
      status: blockedUsers.length ? 'BLOQUEADO' : 'ATIVO',
      view: 'users'
    },
    {
      label: 'Prestadores',
      title: unverifiedProviders.length ? 'Prestadores aguardando verificação' : 'Prestadores verificados',
      detail: `${unverifiedProviders.length} pendente(s)`,
      status: unverifiedProviders.length ? 'PENDENTE' : 'ATIVO',
      view: 'users'
    }
  ];

  return (
    <section className="section active-section admin-attention">
      <div className="section-heading compact-heading">
        <div>
          <h2>Centro de atenção</h2>
          <p>Fila executiva para decidir onde agir primeiro na plataforma.</p>
        </div>
      </div>
      <div className="attention-list">
        {items.map((item) => (
          <article key={item.label}>
            <StatusBadge value={item.status} />
            <div>
              <span>{item.label}</span>
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
            </div>
            <button type="button" onClick={() => onNavigate(item.view)}>Abrir</button>
          </article>
        ))}
      </div>
    </section>
  );
}

export function AdminGrowthSimulator({ overview, planSummary }) {
  const [projection, setProjection] = useState(() => readJsonStorage('adminGrowthProjection', {
    providers: '5',
    clients: '20',
    providerPlan: '79.90',
    clientPlan: '19.90',
    averageTicket: '180'
  }));
  const providerCount = Number(projection.providers || 0);
  const clientCount = Number(projection.clients || 0);
  const providerPlan = Number(projection.providerPlan || 0);
  const clientPlan = Number(projection.clientPlan || 0);
  const averageTicket = Number(projection.averageTicket || 0);
  const currentMrr = Number(planSummary?.totals?.monthly_recurring_revenue || 0);
  const currentGross = Number(overview?.requests?.gross_volume || 0);
  const extraMrr = providerCount * providerPlan + clientCount * clientPlan;
  const extraGross = providerCount * averageTicket * 4;

  function updateProjection(field, value) {
    setProjection((current) => {
      const next = { ...current, [field]: value };
      localStorage.setItem('adminGrowthProjection', JSON.stringify(next));
      return next;
    });
  }

  return (
    <section className="section active-section simulator-panel">
      <div className="section-heading compact-heading">
        <div>
          <h2>Simulador de crescimento</h2>
          <p>Projete impacto comercial a partir de novos assinantes e ticket médio dos serviços.</p>
        </div>
      </div>
      <div className="simulator-grid">
        <label>
          Novos prestadores
          <input type="number" min="0" value={projection.providers} onChange={(event) => updateProjection('providers', event.target.value)} />
        </label>
        <label>
          Novos clientes pagos
          <input type="number" min="0" value={projection.clients} onChange={(event) => updateProjection('clients', event.target.value)} />
        </label>
        <label>
          Plano médio prestador
          <input type="number" min="0" step="0.01" value={projection.providerPlan} onChange={(event) => updateProjection('providerPlan', event.target.value)} />
        </label>
        <label>
          Plano médio cliente
          <input type="number" min="0" step="0.01" value={projection.clientPlan} onChange={(event) => updateProjection('clientPlan', event.target.value)} />
        </label>
        <label>
          Ticket médio serviço
          <input type="number" min="0" step="0.01" value={projection.averageTicket} onChange={(event) => updateProjection('averageTicket', event.target.value)} />
        </label>
        <article className="simulator-result">
          <span>Projeção mensal</span>
          <strong>{currency.format(currentMrr + extraMrr)}</strong>
          <small>+{currency.format(extraMrr)} em MRR e +{currency.format(extraGross)} em volume bruto potencial.</small>
          <div className="finance-split">
            <div>
              <span>MRR atual</span>
              <strong>{currency.format(currentMrr)}</strong>
            </div>
            <div>
              <span>Volume atual</span>
              <strong>{currency.format(currentGross)}</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
