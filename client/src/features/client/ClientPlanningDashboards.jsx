import { ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatPaymentMethod } from '../../utils/commerce.js';
import { formatDateOnly, formatRequestLimit, formatTimeOnly } from '../../utils/presentation.js';
import { readJsonStorage } from '../../utils/storage.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ClientOverviewDashboard({ requests, services, planInfo, favoriteServiceIds, onNavigate }) {
  const activeRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');
  const scheduledActiveRequests = [...activeRequests].filter((request) => request.scheduled_at);
  const overdueRequests = scheduledActiveRequests.filter((request) => new Date(request.scheduled_at).getTime() < Date.now());
  const nextRequest = scheduledActiveRequests
    .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];
  const planLimit = planInfo.subscription?.max_requests_per_month;
  const usedRequests = Number(planInfo.usage?.requests_count || 0);
  const planUsage = planLimit ? Math.min(100, Math.round((usedRequests / Number(planLimit)) * 100)) : 0;
  const recommendedServices = [...services]
    .sort((a, b) => {
      const verified = Number(b.is_verified || 0) - Number(a.is_verified || 0);
      if (verified !== 0) return verified;
      return Number(b.rating || 0) - Number(a.rating || 0);
    })
    .slice(0, 3);

  return (
    <section className="overview-grid">
      <article className="overview-hero client-overview-hero">
        <span className="eyebrow"><Sparkles size={16} /> Próximo passo</span>
        <h3>{nextRequest ? nextRequest.service_title : overdueRequests.length ? `${overdueRequests.length} atendimento(s) precisam de atualização` : 'Encontre um serviço para contratar'}</h3>
        <p>
          {nextRequest
            ? `${formatDateOnly(nextRequest.scheduled_at)} às ${formatTimeOnly(nextRequest.scheduled_at)} com ${nextRequest.provider_name}.`
            : overdueRequests.length
              ? 'Revise suas solicitações em aberto para confirmar andamento, conversar com o prestador ou encerrar o que já foi resolvido.'
            : 'Busque profissionais, salve favoritos e acompanhe tudo pelo painel.'}
        </p>
        <div className="action-strip">
          <button className="primary" type="button" onClick={() => onNavigate('services')}>Buscar serviços</button>
          <button type="button" onClick={() => onNavigate(activeRequests.length ? 'requests' : 'plans')}>{activeRequests.length ? 'Ver solicitações' : 'Ver planos'}</button>
        </div>
      </article>

      <section className="overview-stack">
        <article className="overview-card">
          <span>Plano atual</span>
          <strong>{planInfo.subscription?.name || 'Cliente Gratuito'}</strong>
          <small>{planLimit ? `${usedRequests} de ${planLimit} solicitações usadas neste mês` : 'Solicitações ilimitadas neste plano'}</small>
          {planLimit ? <div className="progress-track"><span style={{ width: `${planUsage}%` }} /></div> : null}
        </article>
        <article className="overview-card">
          <span>Pendências</span>
          <strong>{pendingPayments.length + pendingBillings.length}</strong>
          <small>{pendingPayments.length} pagamentos de serviço e {pendingBillings.length} boletos de plano</small>
          <button type="button" onClick={() => onNavigate('boletos')}>Abrir boletos</button>
        </article>
      </section>

      <section className="section active-section overview-wide">
        <div className="section-heading compact-heading">
          <div>
            <h2>Serviços recomendados</h2>
            <p>Opções verificadas ou bem avaliadas para contratar mais rápido.</p>
          </div>
          <button type="button" onClick={() => onNavigate('services')}>Ver catálogo</button>
        </div>
        <div className="compact-card-grid">
          {recommendedServices.map((service) => (
            <article className="mini-card" key={service.id}>
              <span>{service.category_name}</span>
              <strong>{service.title}</strong>
              <small>{service.provider_name} - {currency.format(service.price)}</small>
              <div className="mini-card-meta">
                {favoriteServiceIds.includes(service.id) ? <span><Star size={14} /> Favorito</span> : null}
                {service.is_verified ? <span><ShieldCheck size={14} /> Verificado</span> : null}
              </div>
            </article>
          ))}
          {recommendedServices.length === 0 && <div className="empty compact">Nenhum serviço ativo para recomendar.</div>}
        </div>
      </section>
    </section>
  );
}

export function ClientRoutineDashboard({ requests, planInfo, onNavigate }) {
  const [checklist, setChecklist] = useState(() => readJsonStorage('clientOverviewChecklist', {
    profile: false,
    favorites: false,
    payments: false,
    review: false
  }));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');
  const waitingReview = requests.filter((request) => request.status === 'CONCLUIDO' && !request.review_rating);
  const activeRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const completion = Object.values(checklist).length
    ? Math.round((Object.values(checklist).filter(Boolean).length / Object.values(checklist).length) * 100)
    : 0;
  const checklistItems = [
    { id: 'profile', label: 'Perfil com endereço e telefone revisados', detail: 'Facilita o contato do prestador.', view: 'profile' },
    { id: 'favorites', label: 'Salvar prestadores favoritos', detail: 'Monte uma lista para contratar mais rápido.', view: 'services' },
    { id: 'payments', label: 'Conferir pagamentos e boletos', detail: `${pendingPayments.length + pendingBillings.length} pendência(s) financeira(s).`, view: 'boletos' },
    { id: 'review', label: 'Avaliar serviços concluídos', detail: `${waitingReview.length} avaliações disponíveis.`, view: 'requests' }
  ];

  function toggleChecklist(id) {
    setChecklist((current) => {
      const next = { ...current, [id]: !current[id] };
      localStorage.setItem('clientOverviewChecklist', JSON.stringify(next));
      return next;
    });
  }

  return (
    <section className="routine-layout">
      <article className="overview-card routine-summary">
        <span>Progresso da rotina</span>
        <strong>{completion}% concluído</strong>
        <small>{activeRequests.length} atendimento(s) em aberto e {waitingReview.length} aguardando avaliação.</small>
        <div className="progress-track"><span style={{ width: `${completion}%` }} /></div>
      </article>
      <section className="section active-section preference-panel">
        <div className="section-heading compact-heading">
          <div>
            <h2>Checklist do cliente</h2>
            <p>Marque o que já foi resolvido e abra a tela certa quando precisar agir.</p>
          </div>
        </div>
        <div className="checklist-grid">
          {checklistItems.map((item) => (
            <label className="checklist-item expanded-checklist-item" key={item.id}>
              <input type="checkbox" checked={Boolean(checklist[item.id])} onChange={() => toggleChecklist(item.id)} />
              <span>
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <button type="button" onClick={(event) => { event.preventDefault(); onNavigate(item.view); }}>Abrir</button>
            </label>
          ))}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Pendências automáticas</h2>
            <p>Resumo gerado com base nas suas solicitações e assinaturas.</p>
          </div>
        </div>
        <div className="attention-list">
          <article>
            <StatusBadge value={pendingPayments.length + pendingBillings.length ? 'PENDENTE' : 'PAGO'} />
            <div>
              <strong>Financeiro</strong>
              <span>{pendingPayments.length} pagamento(s) de serviço e {pendingBillings.length} boleto(s) de plano.</span>
            </div>
            <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
          </article>
          <article>
            <StatusBadge value={waitingReview.length ? 'PENDENTE' : 'ATIVO'} />
            <div>
              <strong>Avaliações</strong>
              <span>{waitingReview.length ? 'Existem serviços concluídos aguardando sua avaliação.' : 'Nenhuma avaliação pendente.'}</span>
            </div>
            <button type="button" onClick={() => onNavigate('requests')}>Pedidos</button>
          </article>
        </div>
      </section>
    </section>
  );
}

export function ClientBudgetDashboard({ requests, planInfo, onNavigate }) {
  const [monthlyBudget, setMonthlyBudget] = useState(() => readJsonStorage('clientMonthlyBudget', '800'));
  const normalizedBudget = Number(monthlyBudget || 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthRequests = requests.filter((request) => String(request.created_at || '').slice(0, 7) === currentMonth);
  const paidAmount = monthRequests
    .filter((request) => request.payment_status === 'PAGO')
    .reduce((total, request) => total + Number(request.total_amount || 0), 0);
  const pendingAmount = monthRequests
    .filter((request) => request.payment_status !== 'PAGO')
    .reduce((total, request) => total + Number(request.total_amount || 0), 0);
  const budgetProgress = normalizedBudget > 0 ? Math.min(100, Math.round((paidAmount / normalizedBudget) * 100)) : 0;
  const remainingBudget = Math.max(0, normalizedBudget - paidAmount);
  const categoryRows = Object.values(monthRequests.reduce((acc, request) => {
    const key = request.service_title || 'Serviço';
    acc[key] = acc[key] || { title: key, amount: 0, count: 0 };
    acc[key].amount += Number(request.total_amount || 0);
    acc[key].count += 1;
    return acc;
  }, {})).sort((a, b) => b.amount - a.amount);

  function updateBudget(value) {
    setMonthlyBudget(value);
    localStorage.setItem('clientMonthlyBudget', JSON.stringify(value));
  }

  return (
    <section className="budget-page">
      <section className="section active-section budget-hero">
        <div className="section-heading compact-heading">
          <div>
            <h2>Limite mensal</h2>
            <p>Controle quanto pretende gastar com serviços neste mês.</p>
          </div>
          <button type="button" onClick={() => onNavigate('payments')}>Ver pagamentos</button>
        </div>
        <div className="budget-grid">
          <article className="overview-card">
            <label>
              Orçamento mensal
              <input type="number" min="0" step="50" value={monthlyBudget} onChange={(event) => updateBudget(event.target.value)} />
            </label>
            <strong>{budgetProgress}% utilizado</strong>
            <small>{currency.format(paidAmount)} pagos de {currency.format(normalizedBudget || 0)} definidos.</small>
            <div className="progress-track"><span style={{ width: `${budgetProgress}%` }} /></div>
          </article>
          <article className="overview-card">
            <span>Saldo planejado</span>
            <strong>{currency.format(remainingBudget)}</strong>
            <small>{currency.format(pendingAmount)} ainda pendente neste mês.</small>
            <button type="button" onClick={() => onNavigate('boletos')}>Abrir boletos</button>
          </article>
          <article className="overview-card">
            <span>Plano e limite</span>
            <strong>{planInfo.subscription?.name || 'Cliente Gratuito'}</strong>
            <small>{formatRequestLimit(planInfo.subscription?.max_requests_per_month)}</small>
            <button type="button" onClick={() => onNavigate('plans')}>Comparar planos</button>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Gastos por serviço</h2>
            <p>Ranking do mês atual por valor contratado.</p>
          </div>
        </div>
        <div className="ranking-list">
          {categoryRows.map((item) => (
            <article key={item.title}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.count} contratação(ões)</span>
              </div>
              <b>{currency.format(item.amount)}</b>
            </article>
          ))}
          {categoryRows.length === 0 && <div className="empty compact">Nenhum gasto registrado neste mês.</div>}
        </div>
      </section>
    </section>
  );
}

export function ClientAgendaDashboard({ requests, onNavigate }) {
  const [filter, setFilter] = useState('PROXIMOS');
  const scheduled = requests.filter((request) => request.scheduled_at);
  const buckets = {
    PROXIMOS: scheduled
      .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now() && request.status !== 'CANCELADO')
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()),
    ATRASADOS: scheduled
      .filter((request) => new Date(request.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status))
      .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()),
    CONCLUIDOS: scheduled
      .filter((request) => request.status === 'CONCLUIDO')
      .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()),
    TODOS: [...scheduled].sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime())
  };
  const visible = buckets[filter] || buckets.PROXIMOS;

  return (
    <section className="agenda-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Linha do tempo</h2>
            <p>Organize seus atendimentos por data e status.</p>
          </div>
          <div className="segmented inline-segmented">
            {[
              ['PROXIMOS', 'Próximos'],
              ['ATRASADOS', 'Atrasados'],
              ['CONCLUIDOS', 'Concluídos'],
              ['TODOS', 'Todos']
            ].map(([value, label]) => (
              <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="timeline-list">
          {visible.map((request) => (
            <article key={request.id}>
              <div className="timeline-date">
                <strong>{formatDateOnly(request.scheduled_at)}</strong>
                <span>{formatTimeOnly(request.scheduled_at)}</span>
              </div>
              <div>
                <strong>{request.service_title}</strong>
                <span>{request.provider_name} - {formatPaymentMethod(request.payment_method)}</span>
              </div>
              <StatusBadge value={request.status} />
            </article>
          ))}
          {visible.length === 0 && <div className="empty compact">Nenhum atendimento encontrado neste filtro.</div>}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Ações rápidas</h2>
            <p>Resolva pendências sem voltar para a tela inicial.</p>
          </div>
        </div>
        <div className="action-strip">
          <button type="button" onClick={() => onNavigate('services')}>Novo serviço</button>
          <button type="button" onClick={() => onNavigate('requests')}>Minhas solicitações</button>
          <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
        </div>
      </section>
    </section>
  );
}
