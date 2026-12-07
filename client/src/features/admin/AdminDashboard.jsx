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
import { RoleOnboardingGuide } from '../../components/RoleOnboardingGuide.jsx';
import { BoletoDashboard } from '../client/ClientBillingDashboards.jsx';
import { SupportDashboard } from '../support/SupportDashboard.jsx';
import { SystemAlertsDashboard } from '../shared/SystemAlertsDashboard.jsx';
import { AdminAuditDashboard } from './AdminAuditDashboard.jsx';
import { AdminCategoriesDashboard } from './AdminCategoriesDashboard.jsx';
import { AdminReportsDashboard } from './AdminReportsDashboard.jsx';
import { AdminServiceFeesDashboard } from './AdminServiceFeesDashboard.jsx';
import { AdminUsersDashboard } from './AdminUsersDashboard.jsx';
import { AdminWithdrawalsDashboard } from './AdminWithdrawalsDashboard.jsx';
import { FinanceDashboard } from './FinanceDashboard.jsx';
import { filterRowsByDateRange, getAdminDateRangePreset } from './admin-report-utils.js';
import { uniqueById } from '../../utils/collections.js';
import { buildPartialLoadMessage, hasResource, loadResourceGroup } from '../../utils/resources.js';
import { readJsonStorage } from '../../utils/storage.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function overviewUrl({ startDate = '', endDate = '' } = {}) {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const query = params.toString();
  return `/admin/overview${query ? `?${query}` : ''}`;
}

export function AdminDashboard({ view, onNavigate }) {
  const [overview, setOverview] = useState(null);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [message, setMessage] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  async function load() {
    const { data, failures } = await loadResourceGroup([
      { key: 'overview', label: 'resumo', request: api(overviewUrl(dateRange)) },
      { key: 'requests', label: 'solicitações', request: api('/admin/requests') },
      { key: 'transactions', label: 'transações', request: api('/admin/transactions') },
      { key: 'withdrawals', label: 'saques', request: api('/admin/withdrawals') },
      { key: 'users', label: 'usuários', request: api('/admin/users') },
      { key: 'categories', label: 'categorias', request: api('/categories') }
    ]);
    if (hasResource(data, 'overview')) setOverview(data.overview);
    if (hasResource(data, 'requests')) setRequests(uniqueById(data.requests));
    if (hasResource(data, 'transactions')) setTransactions(data.transactions);
    if (hasResource(data, 'withdrawals')) setWithdrawals(data.withdrawals);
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

  useEffect(() => {
    if (initialLoading) return undefined;
    let active = true;
    let inFlight = false;
    const refreshVisibleDashboard = () => {
      if (!active || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      load()
        .catch((error) => { if (active) setMessage(error.message); })
        .finally(() => { inFlight = false; });
    };
    const interval = window.setInterval(refreshVisibleDashboard, 30_000);
    window.addEventListener('focus', refreshVisibleDashboard);
    document.addEventListener('visibilitychange', refreshVisibleDashboard);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshVisibleDashboard);
      document.removeEventListener('visibilitychange', refreshVisibleDashboard);
    };
  }, [initialLoading, dateRange]);

  useEffect(() => {
    if (initialLoading) return undefined;
    let active = true;
    api(overviewUrl(dateRange))
      .then((data) => { if (active) setOverview(data); })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [dateRange, initialLoading]);

  async function confirmPayment(id) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/pay`, { method: 'PATCH' });
      const requestId = Number(id);
      const paidAt = new Date().toISOString();
      setRequests((current) => current.map((request) => (
        Number(request.id) === requestId
          ? { ...request, payment_status: 'PAGO', paid_at: paidAt }
          : request
      )));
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
    const summary = [
      { label: 'Clientes', value: overview.users.clients || 0, detail: 'contas cadastradas', icon: UsersRound },
      { label: 'Prestadores', value: overview.users.providers || 0, detail: 'profissionais na base', icon: BriefcaseBusiness },
      { label: 'Volume bruto', value: currency.format(overview.requests.gross_volume || 0), detail: 'movimentado na plataforma', icon: Banknote },
      { label: 'Descontos promocionais', value: currency.format(overview.requests.promotional_discounts || 0), detail: 'incentivos concedidos', icon: Percent },
      { label: 'Receita plataforma', value: currency.format(overview.requests.platform_revenue || 0), detail: 'taxas acumuladas', icon: CheckCircle2 },
      { label: 'Avaliação média', value: overview.quality?.average_rating ? Number(overview.quality.average_rating).toFixed(1) : '-', detail: 'de 5 pontos', icon: Star },
      { label: 'Pagamentos pendentes', value: overview.payments.pending || 0, detail: 'aguardando conciliação', icon: CreditCard },
      { label: 'Saques em aberto', value: filterRowsByDateRange(withdrawals, dateRange).filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status)).length, detail: 'aguardando ação', icon: Banknote }
    ];
    if (['overview', 'reports'].includes(view)) {
      summary.push(
        {
          label: 'Resposta do prestador',
          value: `${Number(overview.requests.provider_response_rate || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`,
          detail: 'aceitas, iniciadas ou concluídas',
          icon: ClipboardList
        },
        {
          label: 'Cancelamento de solicitações',
          value: `${Number(overview.requests.cancellation_rate || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`,
          detail: 'canceladas ÷ solicitações',
          icon: Percent
        },
        {
          label: 'Conversão em contratação',
          value: `${Number(overview.requests.booking_conversion_rate || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`,
          detail: 'concluídas ÷ solicitações',
          icon: CheckCircle2
        }
      );
    }
    return summary;
  }, [overview, withdrawals, dateRange, view]);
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
      description: 'Acompanhe boletos emitidos para a contratação de serviços.',
      icon: ReceiptText
    },
    categories: {
      eyebrow: 'Catálogo',
      title: 'Categorias de serviços',
      description: 'Organize o catálogo para facilitar busca, cadastro e operação comercial.',
      icon: Tags
    },
    'service-fees': {
      eyebrow: 'Administração',
      title: 'Taxas de serviços',
      description: 'Administre em um só lugar as taxas padrão, por categoria, prestador e serviço.',
      icon: Percent
    },
  };
  const header = headers[view] || headers.overview;
  const HeaderIcon = header.icon;
  const filteredRequests = filterRowsByDateRange(requests, dateRange);
  const filteredUsers = filterRowsByDateRange(users, dateRange);
  const filteredTransactions = filterRowsByDateRange(transactions, dateRange);
  const filteredWithdrawals = filterRowsByDateRange(withdrawals, dateRange);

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

      {['overview', 'reports'].includes(view) && (
        <AdminDateRangeFilter
          value={dateRange}
          onChange={(field, value) => setDateRange((current) => ({ ...current, [field]: value }))}
        />
      )}

      <MetricGrid metrics={metrics} />

      {view === 'overview' && !onboardingDismissed && (
        <RoleOnboardingGuide role="ADMIN" onNavigate={onNavigate} onDismiss={() => setOnboardingDismissed(true)} />
      )}

      {view === 'overview' && (
        <section className="section active-section">
          <AdminOverviewInsights overview={overview} requests={filteredRequests} withdrawals={filteredWithdrawals} />
          <AdminAttentionCenter
            requests={filteredRequests}
            users={filteredUsers}
            withdrawals={filteredWithdrawals}
            onNavigate={onNavigate}
          />
          <DataTable rows={filteredRequests.slice(0, 6)} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'total_amount']} />
        </section>
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard
          role="ADMIN"
          requests={requests}
          users={users}
          withdrawals={withdrawals}
          onNavigate={onNavigate}
        />
      )}

      {view === 'support' && (
        <SupportDashboard admin />
      )}

      {view === 'simulator' && (
        <AdminGrowthSimulator overview={overview} />
      )}

      {view === 'reports' && (
        <AdminReportsDashboard
          users={filteredUsers}
          requests={filteredRequests}
          transactions={filteredTransactions}
          withdrawals={filteredWithdrawals}
        />
      )}

      {view === 'audit' && (
        <AdminAuditDashboard
          users={users}
          requests={requests}
          withdrawals={withdrawals}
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
          admin
          onConfirmPayment={confirmPayment}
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

      {view === 'users' && (
        <AdminUsersDashboard
          users={users}
          onStatusChange={updateUserStatus}
          onVerificationChange={updateProviderVerification}
        />
      )}

      {view === 'service-fees' && (
        <AdminServiceFeesDashboard users={users} categories={categories} onChanged={load} />
      )}

      {view === 'categories' && (
        <AdminCategoriesDashboard categories={categories} onChanged={load} />
      )}
    </>
  );
}

export function AdminOverviewInsights({ overview, requests, withdrawals }) {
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

function AdminDateRangeFilter({ value, onChange }) {
  const presets = [
    ['today', 'Hoje'],
    ['last7Days', 'Últimos 7 dias'],
    ['thisMonth', 'Este mês']
  ];

  return (
    <section className="admin-date-range" aria-label="Filtrar relatórios por período">
      <div className="admin-date-range-presets" role="group" aria-label="Períodos rápidos">
        {presets.map(([preset, label]) => {
          const range = getAdminDateRangePreset(preset);
          const selected = value.startDate === range.startDate && value.endDate === range.endDate;
          return (
            <button
              className={selected ? 'active' : ''}
              type="button"
              key={preset}
              aria-pressed={selected}
              onClick={() => {
                onChange('startDate', range.startDate);
                onChange('endDate', range.endDate);
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
      <label>
        <span>Data inicial</span>
        <input
          type="date"
          value={value.startDate}
          max={value.endDate || undefined}
          onChange={(event) => onChange('startDate', event.target.value)}
        />
      </label>
      <label>
        <span>Data final</span>
        <input
          type="date"
          value={value.endDate}
          min={value.startDate || undefined}
          onChange={(event) => onChange('endDate', event.target.value)}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          onChange('startDate', '');
          onChange('endDate', '');
        }}
        disabled={!value.startDate && !value.endDate}
      >
        Limpar período
      </button>
    </section>
  );
}

export function AdminAttentionCenter({ requests, users, withdrawals, onNavigate }) {
  const pendingRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const blockedUsers = users.filter((user) => user.status === 'BLOQUEADO');
  const unverifiedProviders = users.filter((user) => user.role === 'PRESTADOR' && !user.is_verified);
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

export function AdminGrowthSimulator({ overview }) {
  const [projection, setProjection] = useState(() => readJsonStorage('adminGrowthProjection', {
    services: '20',
    serviceFeeRate: '12',
    averageTicket: '180'
  }));
  const nonNegativeNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  };
  const serviceCount = Math.floor(nonNegativeNumber(projection.services));
  const serviceFeeRate = Math.min(100, nonNegativeNumber(projection.serviceFeeRate));
  const averageTicket = nonNegativeNumber(projection.averageTicket);
  const currentRevenue = Number(overview?.requests?.platform_revenue || 0);
  const currentGross = Number(overview?.requests?.gross_volume || 0);
  const extraGross = serviceCount * averageTicket;
  const extraRevenue = extraGross * (serviceFeeRate / 100);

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
          <p>Projete a receita de taxas a partir da quantidade de serviços e do ticket médio.</p>
        </div>
      </div>
      <div className="simulator-grid">
        <label>
          Serviços adicionais
          <input type="number" min="0" step="1" value={projection.services} onChange={(event) => updateProjection('services', event.target.value)} />
        </label>
        <label>
          Taxa média da plataforma (%)
          <input type="number" min="0" max="100" step="0.01" value={projection.serviceFeeRate} onChange={(event) => updateProjection('serviceFeeRate', event.target.value)} />
        </label>
        <label>
          Ticket médio serviço
          <input type="number" min="0" step="0.01" value={projection.averageTicket} onChange={(event) => updateProjection('averageTicket', event.target.value)} />
        </label>
        <article className="simulator-result">
          <span>Projeção mensal</span>
          <strong>{currency.format(currentRevenue + extraRevenue)}</strong>
          <small>+{currency.format(extraRevenue)} em taxas e +{currency.format(extraGross)} em volume bruto potencial.</small>
          <div className="finance-split">
            <div>
              <span>MRR atual</span>
              <strong>{currency.format(currentRevenue)}</strong>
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
