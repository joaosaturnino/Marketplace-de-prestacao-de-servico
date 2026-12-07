import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  ReceiptText,
  Search,
  ShieldCheck,
  Star,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardSkeleton } from '../../components/DashboardSkeleton.jsx';
import { DashboardPageHeader, MessageBanner, MetricGrid } from '../../components/DashboardPrimitives.jsx';
import { RoleOnboardingGuide } from '../../components/RoleOnboardingGuide.jsx';
import { useAutoRefresh } from '../../hooks/useAutoRefresh.js';
import { ServiceRequestModal } from '../payments/ServiceRequestModal.jsx';
import { SupportDashboard } from '../support/SupportDashboard.jsx';
import { SystemAlertsDashboard } from '../shared/SystemAlertsDashboard.jsx';
import { BoletoDashboard, ClientPaymentsDashboard } from './ClientBillingDashboards.jsx';
import { ClientAgendaDashboard, ClientBudgetDashboard, ClientOverviewDashboard, ClientRoutineDashboard } from './ClientPlanningDashboards.jsx';
import { ClientRequestsDashboard, ConversationModal, DeleteRequestModal } from './ClientRequestsDashboard.jsx';
import { uniqueById } from '../../utils/collections.js';
import { createRequestId } from '../../utils/requestId.js';
import { buildPartialLoadMessage, hasResource, loadResourceGroup } from '../../utils/resources.js';
import { readJsonStorage } from '../../utils/storage.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const servicePageSize = 12;

export function ClientDashboard({ view, onNavigate, enableDemoPayments = false }) {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [requests, setRequests] = useState([]);
  const [filters, setFilters] = useState({ search: '', categoryId: '', maxPrice: '', verifiedOnly: false, scheduledAt: '', city: '', minimumRating: '' });
  const [selected, setSelected] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [requestError, setRequestError] = useState('');
  const [conversation, setConversation] = useState({ request: null, messages: [], text: '', loading: false });
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [couponPreview, setCouponPreview] = useState(null);
  const [requestForm, setRequestForm] = useState({
    scheduledAt: '',
    address: '',
    notes: '',
    couponCode: '',
    paymentMethod: 'PIX',
    idempotencyKey: createRequestId('web')
  });
  const [message, setMessage] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [favoriteServiceIds, setFavoriteServiceIds] = useState(() => readJsonStorage('favoriteServices', []));
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [serviceSort, setServiceSort] = useState('RELEVANCIA');
  const [serviceLimit, setServiceLimit] = useState(servicePageSize);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  async function load() {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.categoryId) params.set('categoryId', filters.categoryId);
    if (filters.scheduledAt) params.set('scheduledAt', filters.scheduledAt);
    const { data, failures } = await loadResourceGroup([
      { key: 'services', label: 'serviços', request: api(`/services?${params.toString()}`) },
      { key: 'categories', label: 'categorias', request: api('/categories') },
      { key: 'requests', label: 'solicitações', request: api('/requests/mine') }
    ]);
    if (hasResource(data, 'services')) setServices(data.services);
    if (hasResource(data, 'categories')) setCategories(data.categories);
    if (hasResource(data, 'requests')) setRequests(uniqueById(data.requests));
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

  useAutoRefresh({
    enabled: !initialLoading,
    onRefresh: load,
    onError: (error) => setMessage(error.message)
  });

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      load()
        .catch((error) => setMessage(error.message))
        .finally(() => setInitialLoading(false));
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [filters.search, filters.categoryId, filters.scheduledAt]);

  useEffect(() => {
    setServiceLimit(servicePageSize);
  }, [filters.search, filters.categoryId, filters.maxPrice, filters.verifiedOnly, filters.scheduledAt, filters.city, filters.minimumRating, serviceSort, showFavoritesOnly]);

  async function search(event) {
    event.preventDefault();
    await load();
  }

  async function createRequest(event) {
    event.preventDefault();
    if (requesting) return;

    setMessage('');
    setRequestError('');
    setRequesting(true);

    try {
      const result = await api('/requests', {
        method: 'POST',
        headers: { 'Idempotency-Key': requestForm.idempotencyKey },
        body: JSON.stringify({
          serviceId: selected.id,
          scheduledAt: requestForm.scheduledAt,
          address: requestForm.address,
          notes: requestForm.notes,
          couponCode: requestForm.couponCode,
          paymentMethod: requestForm.paymentMethod
        })
      });
      setPaymentResult(result.payment ? { requestId: result.id, ...result.payment } : null);
      setMessage(result.message || 'Solicitação enviada ao prestador.');
      if (result.payment?.checkout_url) {
        setSelected(null);
        resetRequestForm();
        window.location.assign(result.payment.checkout_url);
      } else if (Number(result.payment?.amount || 0) === 0) {
        setSelected(null);
        resetRequestForm();
      }
      await load();
    } catch (error) {
      setMessage(error.message);
      setRequestError(error.message || 'Não foi possível gerar a cobrança. Verifique a configuração do provedor de pagamento.');
    } finally {
      setRequesting(false);
    }
  }

  function resetRequestForm() {
    setRequestForm({
      scheduledAt: '',
      address: '',
      notes: '',
      couponCode: '',
      paymentMethod: 'PIX',
      idempotencyKey: createRequestId('web')
    });
    setPaymentResult(null);
    setCouponPreview(null);
    setRequestError('');
  }

  async function validateCoupon() {
    if (!selected || !requestForm.couponCode.trim()) {
      setMessage('Informe um código de cupom.');
      return;
    }
    setMessage('');
    try {
      const result = await api('/promotions/validate', {
        method: 'POST',
        body: JSON.stringify({ code: requestForm.couponCode, subtotal: selected.price })
      });
      setCouponPreview(result);
    } catch (error) {
      setCouponPreview(null);
      setMessage(error.message);
    }
  }

  function toggleFavoriteService(serviceId) {
    setFavoriteServiceIds((current) => {
      const next = current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId];
      localStorage.setItem('favoriteServices', JSON.stringify(next));
      return next;
    });
  }

  async function confirmPixPayment(requestId) {
    setMessage('');

    try {
      const result = await api(`/requests/${requestId}/confirm-payment`, { method: 'PATCH' });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function confirmPixFromModal() {
    if (!paymentResult?.requestId) return;

    setMessage('');

    try {
      const result = await api(`/requests/${paymentResult.requestId}/confirm-payment`, { method: 'PATCH' });
      setMessage(result.message);
      setSelected(null);
      resetRequestForm();
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function submitReview(requestId, rating, comment) {
    setMessage('');

    try {
      const result = await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({ requestId, rating, comment })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function cancelRequest(id) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELADO' })
      });
      setMessage(result.message);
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

  const metrics = [
    { label: 'Serviços ativos', value: services.length, detail: 'disponíveis para contratar', icon: BriefcaseBusiness },
    { label: 'Minhas solicitações', value: requests.length, detail: 'no histórico da conta', icon: ClipboardList },
    {
      label: 'Em andamento',
      value: requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status)).length,
      detail: 'exigem acompanhamento',
      icon: CalendarDays
    },
    { label: 'Favoritos salvos', value: favoriteServiceIds.length, detail: 'para acesso rápido', icon: Star }
  ];
  const visibleServices = useMemo(() => {
    const filtered = (showFavoritesOnly
      ? services.filter((service) => favoriteServiceIds.includes(service.id))
      : services)
      .filter((service) => !filters.maxPrice || Number(service.price || 0) <= Number(filters.maxPrice))
      .filter((service) => !filters.verifiedOnly || Boolean(service.is_verified))
      .filter((service) => !filters.city.trim() || `${service.city || ''} ${service.state || ''}`.toLocaleLowerCase('pt-BR').includes(filters.city.trim().toLocaleLowerCase('pt-BR')))
      .filter((service) => !filters.minimumRating || Number(service.rating || 0) >= Number(filters.minimumRating));

    return [...filtered].sort((a, b) => {
      if (serviceSort === 'PRECO_ASC') return Number(a.price || 0) - Number(b.price || 0);
      if (serviceSort === 'PRECO_DESC') return Number(b.price || 0) - Number(a.price || 0);
      if (serviceSort === 'AVALIACAO') return Number(b.rating || 0) - Number(a.rating || 0);
      return Number(b.is_verified || 0) - Number(a.is_verified || 0);
    });
  }, [favoriteServiceIds, filters.city, filters.maxPrice, filters.minimumRating, filters.verifiedOnly, serviceSort, services, showFavoritesOnly]);
  const displayedServices = visibleServices.slice(0, serviceLimit);
  const headers = {
    overview: {
      eyebrow: 'Central do cliente',
      title: 'Seu painel de contratações',
      description: 'Veja próximos atendimentos, pendências financeiras e atalhos para contratar com rapidez.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas do cliente',
      title: 'Pendências e próximas ações',
      description: 'Priorize pagamentos, atendimentos, avaliações e oportunidades para organizar suas contratações.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Atendimento da plataforma',
      description: 'Abra chamados, acompanhe respostas e mantenha o histórico de suporte organizado.',
      icon: MessageSquareText
    },
    routine: {
      eyebrow: 'Minha rotina',
      title: 'Organize suas contratações',
      description: 'Acompanhe pendências pessoais, pagamentos e atendimentos que precisam de ação.',
      icon: CheckCircle2
    },
    budget: {
      eyebrow: 'Orçamento do cliente',
      title: 'Controle seus gastos com serviços',
      description: 'Defina um limite mensal, acompanhe pagamentos e entenda onde seu dinheiro está indo.',
      icon: WalletCards
    },
    agenda: {
      eyebrow: 'Agenda do cliente',
      title: 'Acompanhe seus atendimentos',
      description: 'Veja próximos compromissos, atendimentos atrasados e histórico concluído em uma linha do tempo.',
      icon: CalendarDays
    },
    services: {
      eyebrow: 'Buscar serviços',
      title: 'Encontre um profissional disponível',
      description: 'Filtre por categoria, compare prestadores e acompanhe cada contratação pelo painel.',
      icon: Search
    },
    requests: {
      eyebrow: 'Minhas solicitações',
      title: 'Acompanhe seus pedidos',
      description: 'Veja o status de cada serviço solicitado, prestador responsável e valor contratado.',
      icon: ClipboardList
    },
    payments: {
      eyebrow: 'Pagamentos',
      title: 'Histórico financeiro',
      description: 'Consulte valores, formas de pagamento e situação financeira das suas contratações.',
      icon: CreditCard
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Central de boletos',
      description: 'Copie a linha digitável e acompanhe as datas de vencimento dos seus boletos.',
      icon: ReceiptText
    },
  };
  const header = headers[view] || headers.services;
  const HeaderIcon = header.icon;

  if (initialLoading) return <DashboardSkeleton label="Carregando área do cliente" />;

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

      <MetricGrid metrics={metrics} />

      <MessageBanner message={message} />

      {view === 'overview' && (
        <>
          {!onboardingDismissed && (
            <RoleOnboardingGuide role="CLIENTE" onNavigate={onNavigate} onDismiss={() => setOnboardingDismissed(true)} />
          )}
          <ClientOverviewDashboard
            requests={requests}
            services={services}
            favoriteServiceIds={favoriteServiceIds}
            onNavigate={onNavigate}
          />
        </>
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard role="CLIENTE" requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'support' && (
        <SupportDashboard />
      )}

      {view === 'routine' && (
        <ClientRoutineDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'budget' && (
        <ClientBudgetDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'agenda' && (
        <ClientAgendaDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'services' && (
        <>
          <form className="toolbar" onSubmit={search}>
            <input
              placeholder="Buscar por serviço, descrição ou prestador"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
            <select
              value={filters.categoryId}
              onChange={(event) => setFilters((current) => ({ ...current, categoryId: event.target.value }))}
            >
              <option value="">Todas as categorias</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <input
              inputMode="decimal"
              placeholder="Preço máximo"
              value={filters.maxPrice}
              onChange={(event) => setFilters((current) => ({ ...current, maxPrice: event.target.value }))}
            />
            <label>
              Disponível em
              <input
                type="datetime-local"
                min={new Date(Date.now() + 30 * 60 * 1000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)}
                value={filters.scheduledAt}
                onChange={(event) => setFilters((current) => ({ ...current, scheduledAt: event.target.value }))}
              />
            </label>
            <button className="primary" type="submit">Atualizar</button>
          </form>
          <div className="quick-filter-row" role="group" aria-label="Filtros rápidos de serviços">
            <button className={showFavoritesOnly ? 'active' : ''} type="button" onClick={() => setShowFavoritesOnly((current) => !current)}>
              <Star size={16} /> Favoritos
            </button>
            <button className={filters.verifiedOnly ? 'active' : ''} type="button" onClick={() => setFilters((current) => ({ ...current, verifiedOnly: !current.verifiedOnly }))}>
              <ShieldCheck size={16} /> Verificados
            </button>
            <label className="quick-sort-control">
              Ordenar
              <select value={serviceSort} onChange={(event) => setServiceSort(event.target.value)}>
                <option value="RELEVANCIA">Relevância</option>
                <option value="PRECO_ASC">Menor preço</option>
                <option value="PRECO_DESC">Maior preço</option>
                <option value="AVALIACAO">Melhor avaliação</option>
              </select>
            </label>
            <label className="quick-location-filter">
              <MapPin size={16} aria-hidden="true" />
              <input aria-label="Filtrar por cidade ou estado" placeholder="Cidade ou UF" value={filters.city} onChange={(event) => setFilters((current) => ({ ...current, city: event.target.value }))} />
            </label>
            <label className="quick-sort-control">
              Nota mínima
              <select aria-label="Nota mínima dos prestadores" value={filters.minimumRating} onChange={(event) => setFilters((current) => ({ ...current, minimumRating: event.target.value }))}>
                <option value="">Qualquer nota</option>
                <option value="3">3 ou mais</option>
                <option value="4">4 ou mais</option>
                <option value="4.5">4,5 ou mais</option>
              </select>
            </label>
            {(filters.search || filters.categoryId || filters.maxPrice || filters.verifiedOnly || filters.scheduledAt || filters.city || filters.minimumRating || showFavoritesOnly) && (
              <button type="button" onClick={() => { setFilters({ search: '', categoryId: '', maxPrice: '', verifiedOnly: false, scheduledAt: '', city: '', minimumRating: '' }); setShowFavoritesOnly(false); }}>
                Limpar filtros
              </button>
            )}
          </div>

          <div className="service-results-meta" aria-live="polite">
            <span>{visibleServices.length} serviço(s) encontrado(s)</span>
            {visibleServices.length > serviceLimit ? <span>Mostrando {Math.min(serviceLimit, visibleServices.length)} de {visibleServices.length}</span> : null}
          </div>
          <section className="grid cards">
            {visibleServices.length === 0 ? (
              <div className="empty">Nenhum serviço encontrado com os filtros atuais.</div>
            ) : displayedServices.map((service) => {
              const isFavorite = favoriteServiceIds.includes(service.id);
              return (
              <article className="card" key={service.id}>
                <div className="card-top">
                  <span>{service.category_name}</span>
                  <div className="card-badges">
                    <button
                      className={`favorite-button ${isFavorite ? 'active' : ''}`}
                      type="button"
                      onClick={() => toggleFavoriteService(service.id)}
                      title={isFavorite ? 'Remover dos favoritos' : 'Salvar favorito'}
                      aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar favorito'}
                    >
                      <Star size={15} />
                    </button>
                    {Number(service.rating || 0) > 0 && <span className="rating-pill"><Star size={15} /> {Number(service.rating).toFixed(1)}</span>}
                    {service.is_verified ? <span className="verified"><ShieldCheck size={16} /> Verificado</span> : null}
                  </div>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <div className="meta">
                  <strong>{currency.format(service.price)}</strong>
                  <span>{service.provider_name} - {service.city || 'Cidade não informada'} {service.state || ''}</span>
                </div>
                <button className="card-action" type="button" onClick={() => { setSelected(service); setRequestError(''); }}>Solicitar</button>
              </article>
              );
            })}
          </section>
          {visibleServices.length > serviceLimit && (
            <button className="load-more-button" type="button" onClick={() => setServiceLimit((current) => current + servicePageSize)}>
              Carregar mais serviços
            </button>
          )}
        </>
      )}

      {view === 'requests' && (
        <ClientRequestsDashboard
          requests={requests}
          onSubmitReview={submitReview}
          onCancelRequest={cancelRequest}
          onDeleteRequest={deleteRequest}
          onOpenConversation={openConversation}
        />
      )}

      {view === 'payments' && (
        <ClientPaymentsDashboard requests={requests} onConfirmPix={confirmPixPayment} enableDemoPayments={enableDemoPayments} />
      )}

      {view === 'boletos' && (
        <BoletoDashboard requests={requests} onConfirmPayment={enableDemoPayments ? confirmPixPayment : undefined} enableDemoPayments={enableDemoPayments} />
      )}

      <ServiceRequestModal
        selected={selected}
        form={requestForm}
        setForm={setRequestForm}
        couponPreview={couponPreview}
        setCouponPreview={setCouponPreview}
        paymentResult={paymentResult}
        requestError={requestError}
        requesting={requesting}
        onValidateCoupon={validateCoupon}
        onSubmit={createRequest}
        onConfirmDemoPayment={confirmPixFromModal}
        enableDemoPayments={enableDemoPayments}
        onClose={() => { setSelected(null); resetRequestForm(); }}
      />

      {conversation.request && (
        <ConversationModal
          conversation={conversation}
          setConversation={setConversation}
          onSubmit={sendConversationMessage}
          currentRole="CLIENTE"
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
