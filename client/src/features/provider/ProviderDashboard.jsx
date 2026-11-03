import {
  Banknote,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  MessageSquareText,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  UserRoundPlus,
  UsersRound,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardSkeleton } from '../../components/DashboardSkeleton.jsx';
import { DashboardPageHeader, MessageBanner, MetricGrid, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { BoletoDashboard } from '../client/ClientBillingDashboards.jsx';
import { ConversationModal, DeleteRequestModal } from '../client/ClientRequestsDashboard.jsx';
import { SupportDashboard } from '../support/SupportDashboard.jsx';
import { SystemAlertsDashboard } from '../shared/SystemAlertsDashboard.jsx';
import { ProviderClientsDashboard, ProviderFinanceDashboard, ProviderGoalsDashboard, ProviderOverviewDashboard, ProviderPricingDashboard } from './ProviderAnalyticsDashboards.jsx';
import { ProviderPayoutDashboard, ProviderPlansDashboard, ProviderReviewsDashboard } from './ProviderCommercialDashboards.jsx';
import { formatPaymentMethod } from '../../utils/commerce.js';
import { uniqueById } from '../../utils/collections.js';
import { formatDateOnly, formatPlanLimit, formatRatingAverage, formatTimeOnly } from '../../utils/presentation.js';
import { buildPartialLoadMessage, hasResource, loadResourceGroup } from '../../utils/resources.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProviderDashboard({ view, onNavigate }) {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [planInfo, setPlanInfo] = useState({ plans: [], subscription: null, usage: { services_count: 0 } });
  const [payoutInfo, setPayoutInfo] = useState({ account: null, balance: { available_amount: 0, pending_fee_amount: 0 }, withdrawals: [] });
  const [message, setMessage] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [form, setForm] = useState({ categoryId: '', title: '', description: '', price: '', durationMinutes: 60 });
  const [editingService, setEditingService] = useState(null);
  const [conversation, setConversation] = useState({ request: null, messages: [], text: '', loading: false });
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [requestFilter, setRequestFilter] = useState('TODOS');
  const [serviceStatusFilter, setServiceStatusFilter] = useState('TODOS');

  async function load() {
    const { data, failures } = await loadResourceGroup([
      { key: 'categories', label: 'categorias', request: api('/categories') },
      { key: 'services', label: 'serviços', request: api('/services/mine') },
      { key: 'requests', label: 'solicitações', request: api('/requests/mine') },
      { key: 'reviews', label: 'avaliações', request: api('/reviews/mine') },
      { key: 'plans', label: 'planos', request: api('/plans/mine') },
      { key: 'payouts', label: 'saques', request: api('/payouts/account') }
    ]);
    if (hasResource(data, 'categories')) setCategories(data.categories);
    if (hasResource(data, 'services')) setServices(data.services);
    if (hasResource(data, 'requests')) setRequests(uniqueById(data.requests));
    if (hasResource(data, 'reviews')) setReviews(data.reviews);
    if (hasResource(data, 'plans')) setPlanInfo(data.plans);
    if (hasResource(data, 'payouts')) setPayoutInfo(data.payouts);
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

  function resetServiceForm() {
    setEditingService(null);
    setForm({ categoryId: '', title: '', description: '', price: '', durationMinutes: 60 });
  }

  function startServiceEdit(service) {
    setEditingService(service);
    setForm({
      categoryId: service.category_id,
      title: service.title,
      description: service.description,
      price: service.price,
      durationMinutes: service.duration_minutes
    });
  }

  async function saveService(event) {
    event.preventDefault();
    setMessage('');

    try {
      const path = editingService ? `/services/${editingService.id}` : '/services';
      const method = editingService ? 'PATCH' : 'POST';
      const result = await api(path, { method, body: JSON.stringify(form) });
      resetServiceForm();
      setMessage(result.message || (editingService ? 'Serviço atualizado.' : 'Serviço cadastrado.'));
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateRequest(id, status) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setMessage(result.message || 'Solicitação atualizada.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function deleteRequest(id) {
    setDeleteCandidate(requests.find((request) => request.id === id) || null);
  }

  async function confirmDeleteRequest() {
    if (!deleteCandidate) return;

    setMessage('');

    try {
      const result = await api(`/requests/${deleteCandidate.id}`, { method: 'DELETE' });
      setDeleteCandidate(null);
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateServiceStatus(id, status) {
    setMessage('');

    try {
      const result = await api(`/services/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function openConversation(request) {
    setConversation({ request, messages: [], text: '', loading: true });

    try {
      const messages = await api(`/messages/${request.id}`);
      setConversation({ request, messages, text: '', loading: false });
    } catch (error) {
      setMessage(error.message);
      setConversation({ request: null, messages: [], text: '', loading: false });
    }
  }

  async function sendConversationMessage(event) {
    event.preventDefault();
    if (!conversation.request || !conversation.text.trim()) return;

    const text = conversation.text;
    setConversation((current) => ({ ...current, text: '', loading: true }));

    try {
      await api(`/messages/${conversation.request.id}`, {
        method: 'POST',
        body: JSON.stringify({ message: text })
      });
      const messages = await api(`/messages/${conversation.request.id}`);
      setConversation((current) => ({ ...current, messages, loading: false }));
    } catch (error) {
      setMessage(error.message);
      setConversation((current) => ({ ...current, text, loading: false }));
    }
  }

  async function refreshPlans() {
    const planRows = await api('/plans/mine');
    setPlanInfo(planRows);
    await load();
  }

  const metrics = [
    { label: 'Serviços cadastrados', value: services.length, detail: 'ofertas publicadas', icon: BriefcaseBusiness },
    { label: 'Solicitações recebidas', value: requests.length, detail: 'no histórico comercial', icon: ClipboardList },
    { label: 'Avaliação média', value: formatRatingAverage(reviews), detail: `${reviews.length} avaliação(ões)`, icon: Star },
    { label: 'Plano atual', value: planInfo.subscription?.name || 'Sem plano', detail: 'capacidade comercial', icon: ShieldCheck },
    { label: 'Saldo disponível', value: currency.format(payoutInfo.balance?.available_amount || 0), detail: 'liberado para saque', icon: Banknote },
    { label: 'A receber líquido', value: currency.format(requests.reduce((total, item) => total + Number(item.provider_amount || 0), 0)), detail: 'após taxas da plataforma', icon: WalletCards }
  ];
  const financeTotals = useMemo(() => {
    const gross = requests.reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const fees = requests.reduce((total, request) => total + Number(request.platform_fee || 0), 0);
    const net = requests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const paidNet = requests
      .filter((request) => request.payment_status === 'PAGO')
      .reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const pendingNet = requests
      .filter((request) => request.payment_status !== 'PAGO')
      .reduce((total, request) => total + Number(request.provider_amount || 0), 0);

    return {
      gross,
      fees,
      net,
      paidNet,
      pendingNet,
      paidCount: requests.filter((request) => request.payment_status === 'PAGO').length,
      pendingCount: requests.filter((request) => request.payment_status !== 'PAGO').length
    };
  }, [requests]);
  const hasActivePlan = Boolean(planInfo.subscription);
  const planLimit = planInfo.subscription?.max_services;
  const hasServiceSlots = hasActivePlan && (planLimit === null || planLimit === undefined || services.length < Number(planLimit));
  const filteredServices = serviceStatusFilter === 'TODOS'
    ? services
    : services.filter((service) => service.status === serviceStatusFilter);
  const filteredRequests = requestFilter === 'TODOS' ? requests : requests.filter((request) => request.status === requestFilter);
  const headers = {
    overview: {
      eyebrow: 'Central do prestador',
      title: 'Sua operação em tempo real',
      description: 'Acompanhe pedidos, agenda, serviços publicados, saldo e alertas para vender melhor.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas do prestador',
      title: 'Pendências da operação',
      description: 'Veja pedidos aguardando resposta, taxas, saques e pontos de melhoria dos serviços.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Atendimento da plataforma',
      description: 'Abra chamados, acompanhe respostas e resolva pendências com a administração.',
      icon: MessageSquareText
    },
    goals: {
      eyebrow: 'Metas do prestador',
      title: 'Planeje receita e desempenho',
      description: 'Defina a meta mensal, veja o progresso e identifique os serviços que mais movimentam sua agenda.',
      icon: Sparkles
    },
    pricing: {
      eyebrow: 'Precificação',
      title: 'Análise de preços e demanda dos serviços',
      description: 'Compare valor atual, volume contratado e sugestões para melhorar rentabilidade.',
      icon: Banknote
    },
    clients: {
      eyebrow: 'Carteira de clientes',
      title: 'Entenda recorrência e valor por cliente',
      description: 'Veja quem mais contrata, ticket líquido e oportunidades de relacionamento.',
      icon: UsersRound
    },
    services: {
      eyebrow: 'Área do prestador',
      title: 'Publique serviços e acompanhe sua oferta',
      description: 'Cadastre sua oferta, ajuste preços e mantenha seus serviços disponíveis para clientes.',
      icon: UserRoundPlus
    },
    requests: {
      eyebrow: 'Solicitações',
      title: 'Gerencie pedidos recebidos',
      description: 'Aceite atendimentos, conclua serviços e acompanhe os valores relacionados.',
      icon: ClipboardList
    },
    agenda: {
      eyebrow: 'Agenda',
      title: 'Próximos atendimentos',
      description: 'Veja solicitações em aberto e organize sua operação diária.',
      icon: CalendarDays
    },
    finance: {
      eyebrow: 'Financeiro do prestador',
      title: 'Valores a receber e taxas',
      description: 'Acompanhe o bruto contratado, as taxas da plataforma e o valor líquido de cada serviço.',
      icon: WalletCards
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Boletos de clientes e planos',
      description: 'Acompanhe cobranças pendentes e dados de pagamento gerados para sua operação.',
      icon: ReceiptText
    },
    payouts: {
      eyebrow: 'Saques e conta',
      title: 'Saldo disponível e retirada',
      description: 'Cadastre PIX ou conta bancária, acompanhe taxas pendentes e solicite saque.',
      icon: Banknote
    },
    plans: {
      eyebrow: 'Planos e assinatura',
      title: 'Defina sua capacidade comercial',
      description: 'Escolha o plano que controla limite de serviços, taxa da plataforma e nível de suporte.',
      icon: ShieldCheck
    },
    reviews: {
      eyebrow: 'Reputação',
      title: 'Avaliações dos clientes',
      description: 'Acompanhe notas, comentários e qualidade percebida nos atendimentos concluídos.',
      icon: Star
    }
  };
  const header = headers[view] || headers.services;
  const HeaderIcon = header.icon;

  if (initialLoading) return <DashboardSkeleton label="Carregando área do prestador" />;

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
        <ProviderOverviewDashboard
          services={services}
          requests={requests}
          reviews={reviews}
          planInfo={planInfo}
          payoutInfo={payoutInfo}
          financeTotals={financeTotals}
          onNavigate={onNavigate}
        />
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard
          role="PRESTADOR"
          requests={requests}
          services={services}
          planInfo={planInfo}
          payoutInfo={payoutInfo}
          onNavigate={onNavigate}
        />
      )}

      {view === 'support' && (
        <SupportDashboard />
      )}

      {view === 'goals' && (
        <ProviderGoalsDashboard requests={requests} financeTotals={financeTotals} />
      )}

      {view === 'pricing' && (
        <ProviderPricingDashboard services={services} requests={requests} />
      )}

      {view === 'clients' && (
        <ProviderClientsDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'services' && (
        <section className="split">
          <form className="panel" onSubmit={saveService}>
            <div className="panel-title">
              <h3>{editingService ? 'Editar serviço' : 'Novo serviço'}</h3>
              {editingService ? <Pencil size={18} /> : <Plus size={18} />}
            </div>
            <div className={hasServiceSlots ? 'form-note' : 'form-note warning'}>
              <strong>{hasActivePlan ? `Plano ${planInfo.subscription.name}` : 'Plano necessario'}</strong>
              <span>
                {hasActivePlan
                  ? `${formatPlanLimit(planLimit)} permitidos. Você usa ${services.length}.`
                  : 'Assine um plano para publicar serviços na plataforma.'}
              </span>
            </div>
            <label>
              Categoria
              <select required value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}>
                <option value="">Selecione</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              Título
              <input required minLength="2" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              Descrição
              <textarea required minLength="2" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </label>
            <div className="form-grid">
              <label>
                Preço
                  <input required type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} />
              </label>
              <label>
                Minutos
                  <input required type="number" min="15" step="1" value={form.durationMinutes} onChange={(event) => setForm((current) => ({ ...current, durationMinutes: event.target.value }))} />
              </label>
            </div>
            <button className="primary" type="submit" disabled={!editingService && !hasServiceSlots}>
              {editingService ? 'Salvar alterações' : hasServiceSlots ? 'Cadastrar serviço' : hasActivePlan ? 'Limite do plano atingido' : 'Escolha um plano'}
            </button>
            {editingService && (
              <button type="button" onClick={resetServiceForm}>Cancelar edição</button>
            )}
          </form>

          <section className="panel">
            <div className="panel-title">
              <h3>Meus serviços</h3>
              <div className="segmented mini-segmented">
                {['TODOS', 'ATIVO', 'PAUSADO'].map((status) => (
                  <button className={serviceStatusFilter === status ? 'active' : ''} type="button" key={status} onClick={() => setServiceStatusFilter(status)}>
                    {status === 'TODOS' ? 'Todos' : status}
                  </button>
                ))}
              </div>
            </div>
            <div className="stack">
              {filteredServices.length === 0 ? (
                <div className="empty compact">Nenhum serviço encontrado neste filtro.</div>
              ) : (
                filteredServices.map((service) => (
                  <div className="list-item service-management-row" key={service.id}>
                    <div>
                      <strong>{service.title}</strong>
                      <span>{service.category_name} - {currency.format(service.price)} - {service.duration_minutes} min</span>
                    </div>
                    <div className="row-actions">
                      <StatusBadge value={service.status} />
                      <button type="button" onClick={() => startServiceEdit(service)}>
                        <Pencil size={16} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => updateServiceStatus(service.id, service.status === 'ATIVO' ? 'PAUSADO' : 'ATIVO')}
                      >
                        {service.status === 'ATIVO' ? 'Pausar' : 'Ativar'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </section>
      )}

      {(view === 'requests' || view === 'agenda') && (
      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>{view === 'agenda' ? 'Agenda operacional' : 'Solicitações recebidas'}</h2>
            <p>{view === 'agenda' ? 'Filtre por etapa para organizar os próximos atendimentos.' : 'Atualize cada atendimento conforme pagamento e andamento.'}</p>
          </div>
          <div className="segmented inline-segmented">
            {['TODOS', 'SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'].map((status) => (
              <button className={requestFilter === status ? 'active' : ''} type="button" key={status} onClick={() => setRequestFilter(status)}>
                {status === 'TODOS' ? 'Todas' : status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          {filteredRequests.length === 0 ? (
            <div className="empty">Nenhuma solicitação encontrada para este filtro.</div>
          ) : filteredRequests.map((request) => (
            <article className="request-row" key={request.id}>
              <div className="request-main">
                <strong>{request.service_title}</strong>
                <span>Cliente: {request.client_name}</span>
              </div>
              <div className="request-details-grid">
                <div>
                  <span>Data</span>
                  <strong>{formatDateOnly(request.scheduled_at)}</strong>
                </div>
                <div>
                  <span>Horário</span>
                  <strong>{formatTimeOnly(request.scheduled_at)}</strong>
                </div>
                <div>
                  <span>Endereço</span>
                  <strong>{request.address || 'Não informado'}</strong>
                </div>
                <div>
                  <span>Pagamento</span>
                  <strong>{formatPaymentMethod(request.payment_method)}</strong>
                </div>
              </div>
              {request.notes && (
                <div className="request-note">
                  <span>Observações</span>
                  <strong>{request.notes}</strong>
                </div>
              )}
              <div className="request-value">
                <span>Valor líquido</span>
                <strong>{currency.format(request.provider_amount || 0)}</strong>
              </div>
              <StatusBadge value={request.status} />
              <StatusBadge value={request.payment_status || 'PENDENTE'} />
              <div className="actions">
                <button type="button" onClick={() => openConversation(request)}>
                  <MessageSquareText size={16} /> Conversar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'SOLICITADO'}
                  onClick={() => updateRequest(request.id, 'ACEITO')}
                >
                  Aceitar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'ACEITO'}
                  onClick={() => updateRequest(request.id, 'EM_ANDAMENTO')}
                >
                  Iniciar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'EM_ANDAMENTO'}
                  onClick={() => updateRequest(request.id, 'CONCLUIDO')}
                >
                  Concluir
                </button>
                {request.status === 'CANCELADO' && (
                  <button type="button" onClick={() => deleteRequest(request.id)}>
                    <Trash2 size={16} /> Excluir
                  </button>
                )}
              </div>
              {request.payment_status !== 'PAGO' && (
                <small className="row-warning">Aguardando pagamento para liberar o atendimento.</small>
              )}
            </article>
          ))}
        </div>
      </section>
      )}

      {view === 'finance' && (
        <ProviderFinanceDashboard requests={requests} totals={financeTotals} subscription={planInfo.subscription} />
      )}

      {view === 'boletos' && (
        <BoletoDashboard requests={requests} billings={planInfo.billings} />
      )}

      {view === 'plans' && (
        <ProviderPlansDashboard planInfo={planInfo} onChanged={refreshPlans} />
      )}

      {view === 'payouts' && (
        <ProviderPayoutDashboard payoutInfo={payoutInfo} onChanged={load} />
      )}

      {view === 'reviews' && (
        <ProviderReviewsDashboard reviews={reviews} />
      )}

      {conversation.request && (
        <ConversationModal
          conversation={conversation}
          setConversation={setConversation}
          onSubmit={sendConversationMessage}
          currentRole="PRESTADOR"
        />
      )}

      {deleteCandidate && (
        <DeleteRequestModal
          request={deleteCandidate}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDeleteRequest}
        />
      )}
    </>
  );
}
