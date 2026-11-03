import { Banknote, BriefcaseBusiness, CheckCircle2, Clock3, WalletCards } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { formatFeeStatus, formatPaymentMethod } from '../../utils/commerce.js';
import { formatDateOnly, formatRatingAverage, formatTimeOnly } from '../../utils/presentation.js';
import { readJsonStorage } from '../../utils/storage.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProviderOverviewDashboard({ services, requests, reviews, planInfo, payoutInfo, financeTotals, onNavigate }) {
  const waitingRequests = requests.filter((request) => request.status === 'SOLICITADO');
  const activeServices = services.filter((service) => service.status === 'ATIVO');
  const pausedServices = services.filter((service) => service.status === 'PAUSADO');
  const unpaidRequests = requests.filter((request) => (request.payment_status || 'PENDENTE') !== 'PAGO');
  const scheduledRequests = [...requests].filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status) && request.scheduled_at);
  const overdueAgenda = scheduledRequests.filter((request) => new Date(request.scheduled_at).getTime() < Date.now());
  const nextAgenda = scheduledRequests
    .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];
  const planLimit = planInfo.subscription?.max_services;
  const serviceUsage = planLimit ? Math.min(100, Math.round((services.length / Number(planLimit)) * 100)) : 0;

  return (
    <section className="overview-grid">
      <article className="overview-hero provider-overview-hero">
        <span className="eyebrow"><BriefcaseBusiness size={16} /> Painel comercial</span>
        <h3>{waitingRequests.length ? `${waitingRequests.length} solicitações aguardando` : overdueAgenda.length ? `${overdueAgenda.length} atendimentos precisam de atualização` : 'Operação em dia'}</h3>
        <p>
          {nextAgenda
            ? `Próximo atendimento: ${nextAgenda.service_title}, ${formatDateOnly(nextAgenda.scheduled_at)} às ${formatTimeOnly(nextAgenda.scheduled_at)}.`
            : overdueAgenda.length
              ? 'Revise a agenda para atualizar atendimentos que ficaram abertos depois da data marcada.'
            : 'Mantenha serviços ativos, acompanhe pagamentos e solicite saques quando houver saldo disponível.'}
        </p>
        <div className="action-strip">
          <button className="primary" type="button" onClick={() => onNavigate(waitingRequests.length ? 'requests' : 'services')}>
            {waitingRequests.length ? 'Responder pedidos' : 'Gerenciar serviços'}
          </button>
          <button type="button" onClick={() => onNavigate('goals')}>Abrir metas</button>
        </div>
      </article>

      <section className="overview-stack">
        <article className="overview-card">
          <span>Serviços publicados</span>
          <strong>{activeServices.length} ativos</strong>
          <small>{pausedServices.length} pausados - {planLimit ? `${services.length}/${planLimit} do plano` : 'limite ilimitado'}</small>
          {planLimit ? <div className="progress-track"><span style={{ width: `${serviceUsage}%` }} /></div> : null}
        </article>
        <article className="overview-card">
          <span>Saldo disponível</span>
          <strong>{currency.format(payoutInfo.balance?.available_amount || 0)}</strong>
          <small>{currency.format(financeTotals.pendingNet)} aguardando pagamento</small>
          <button type="button" onClick={() => onNavigate('finance')}>Abrir financeiro</button>
        </article>
      </section>

      <section className="section active-section overview-wide">
        <div className="section-heading compact-heading">
          <div>
            <h2>Alertas do prestador</h2>
            <p>Pontos que merecem ação para manter a operação fluindo.</p>
          </div>
        </div>
        <div className="attention-list">
          <article>
            <StatusBadge value={waitingRequests.length ? 'PENDENTE' : 'ATIVO'} />
            <div>
              <strong>{waitingRequests.length ? 'Pedidos aguardando resposta' : 'Nenhum pedido novo parado'}</strong>
              <span>{waitingRequests.length ? 'Aceite quando o pagamento estiver confirmado.' : 'Sua fila de solicitações está organizada.'}</span>
            </div>
            <button type="button" onClick={() => onNavigate('requests')}>Solicitações</button>
          </article>
          <article>
            <StatusBadge value={unpaidRequests.length ? 'PENDENTE' : 'PAGO'} />
            <div>
              <strong>{unpaidRequests.length ? 'Pagamentos pendentes' : 'Pagamentos em dia'}</strong>
              <span>{unpaidRequests.length} atendimento(s) ainda sem confirmação financeira.</span>
            </div>
            <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
          </article>
          <article>
            <StatusBadge value={reviews.length ? 'ATIVO' : 'PENDENTE'} />
            <div>
              <strong>Reputação</strong>
              <span>Média atual {formatRatingAverage(reviews)} em {reviews.length} avaliações.</span>
            </div>
            <button type="button" onClick={() => onNavigate('reviews')}>Avaliações</button>
          </article>
        </div>
      </section>
    </section>
  );
}

export function ProviderGoalsDashboard({ requests, financeTotals }) {
  const [monthlyGoal, setMonthlyGoal] = useState(() => readJsonStorage('providerMonthlyGoal', '5000'));
  const [ticketGoal, setTicketGoal] = useState(() => readJsonStorage('providerTicketGoal', '250'));
  const normalizedGoal = Number(monthlyGoal || 0);
  const normalizedTicketGoal = Number(ticketGoal || 0);
  const goalProgress = normalizedGoal > 0 ? Math.min(100, Math.round((financeTotals.net / normalizedGoal) * 100)) : 0;
  const paidRequests = requests.filter((request) => request.payment_status === 'PAGO');
  const averageTicket = paidRequests.length
    ? paidRequests.reduce((total, request) => total + Number(request.provider_amount || 0), 0) / paidRequests.length
    : 0;
  const ticketProgress = normalizedTicketGoal > 0 ? Math.min(100, Math.round((averageTicket / normalizedTicketGoal) * 100)) : 0;
  const remainingGoal = Math.max(0, normalizedGoal - financeTotals.net);
  const serviceRanking = Object.values(requests.reduce((acc, request) => {
    const key = request.service_title || 'Serviço';
    acc[key] = acc[key] || { title: key, count: 0, amount: 0 };
    acc[key].count += 1;
    acc[key].amount += Number(request.provider_amount || 0);
    return acc;
  }, {})).sort((a, b) => b.amount - a.amount);

  function updateMonthlyGoal(value) {
    setMonthlyGoal(value);
    localStorage.setItem('providerMonthlyGoal', JSON.stringify(value));
  }

  function updateTicketGoal(value) {
    setTicketGoal(value);
    localStorage.setItem('providerTicketGoal', JSON.stringify(value));
  }

  return (
    <section className="goals-page">
      <section className="section active-section goal-panel">
        <div className="section-heading compact-heading">
          <div>
            <h2>Metas financeiras</h2>
            <p>Defina metas locais para acompanhar progresso sem depender de configuração do servidor.</p>
          </div>
        </div>
        <div className="goal-grid">
          <article className="overview-card goal-card">
            <label>
              Meta mensal líquida
              <input type="number" min="0" step="50" value={monthlyGoal} onChange={(event) => updateMonthlyGoal(event.target.value)} />
            </label>
            <strong>{goalProgress}% da meta</strong>
            <small>{currency.format(financeTotals.net)} de {currency.format(normalizedGoal || 0)}. Faltam {currency.format(remainingGoal)}.</small>
            <div className="progress-track"><span style={{ width: `${goalProgress}%` }} /></div>
          </article>
          <article className="overview-card goal-card">
            <label>
              Meta de ticket médio
              <input type="number" min="0" step="10" value={ticketGoal} onChange={(event) => updateTicketGoal(event.target.value)} />
            </label>
            <strong>{currency.format(averageTicket)}</strong>
            <small>{ticketProgress}% da meta de {currency.format(normalizedTicketGoal || 0)}</small>
            <div className="progress-track"><span style={{ width: `${ticketProgress}%` }} /></div>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Ranking de serviços</h2>
            <p>Veja quais ofertas mais contribuem para sua receita líquida.</p>
          </div>
        </div>
        <div className="ranking-list">
          {serviceRanking.map((item, index) => (
            <article key={item.title}>
              <div>
                <strong>{index + 1}. {item.title}</strong>
                <span>{item.count} atendimento(s)</span>
              </div>
              <b>{currency.format(item.amount)}</b>
            </article>
          ))}
          {serviceRanking.length === 0 && <div className="empty compact">Sem atendimentos para ranquear ainda.</div>}
        </div>
      </section>
    </section>
  );
}

export function ProviderPricingDashboard({ services, requests }) {
  const [marginTarget, setMarginTarget] = useState(() => readJsonStorage('providerMarginTarget', '20'));
  const normalizedMargin = Number(marginTarget || 0);
  const rows = services.map((service) => {
    const serviceRequests = requests.filter((request) => request.service_title === service.title);
    const revenue = serviceRequests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const averageNet = serviceRequests.length ? revenue / serviceRequests.length : 0;
    const price = Number(service.price || 0);
    const suggestedPrice = Number((price * (1 + normalizedMargin / 100)).toFixed(2));
    const demand = serviceRequests.length >= 5 ? 'Alta' : serviceRequests.length >= 2 ? 'Média' : 'Baixa';
    const action = serviceRequests.length >= 3 && averageNet >= price * 0.7
      ? 'Pode testar reajuste'
      : serviceRequests.length === 0
        ? 'Melhorar descrição/oferta'
        : 'Manter e observar';
    return { service, serviceRequests, revenue, averageNet, suggestedPrice, demand, action };
  }).sort((a, b) => b.revenue - a.revenue);

  function updateMargin(value) {
    setMarginTarget(value);
    localStorage.setItem('providerMarginTarget', JSON.stringify(value));
  }

  return (
    <section className="pricing-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Regra de reajuste</h2>
            <p>Use uma margem alvo para simular novos preços sobre a tabela atual.</p>
          </div>
        </div>
        <div className="pricing-control">
          <label>
            Margem alvo %
            <input type="number" min="0" max="100" step="1" value={marginTarget} onChange={(event) => updateMargin(event.target.value)} />
          </label>
          <article>
            <span>Serviços analisados</span>
            <strong>{services.length}</strong>
            <small>{requests.length} solicitações consideradas.</small>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Análise por oferta</h2>
            <p>Compare preço, demanda, receita líquida e sugestão comercial.</p>
          </div>
        </div>
        <div className="pricing-list">
          {rows.map(({ service, serviceRequests, revenue, averageNet, suggestedPrice, demand, action }) => (
            <article key={service.id}>
              <div className="pricing-main">
                <span>{service.category_name}</span>
                <strong>{service.title}</strong>
                <small>{service.duration_minutes} min - {service.status}</small>
              </div>
              <div className="pricing-values">
                <div><span>Atual</span><strong>{currency.format(service.price)}</strong></div>
                <div><span>Sugerido</span><strong>{currency.format(suggestedPrice)}</strong></div>
                <div><span>Demanda</span><strong>{demand}</strong></div>
                <div><span>Receita</span><strong>{currency.format(revenue)}</strong></div>
                <div><span>Ticket líquido</span><strong>{currency.format(averageNet)}</strong></div>
              </div>
              <StatusBadge value={action === 'Pode testar reajuste' ? 'ATIVO' : action === 'Melhorar descrição/oferta' ? 'PENDENTE' : 'EM_ANDAMENTO'} />
              <small className="pricing-action">{action} - {serviceRequests.length} atendimento(s)</small>
            </article>
          ))}
          {rows.length === 0 && <div className="empty compact">Cadastre serviços para analisar precificação.</div>}
        </div>
      </section>
    </section>
  );
}

export function ProviderClientsDashboard({ requests, onNavigate }) {
  const [filter, setFilter] = useState('TODOS');
  const clients = Object.values(requests.reduce((acc, request) => {
    const key = request.client_name || 'Cliente';
    acc[key] = acc[key] || {
      name: key,
      requests: 0,
      completed: 0,
      pending: 0,
      revenue: 0,
      lastDate: request.scheduled_at || request.created_at,
      services: new Set()
    };
    acc[key].requests += 1;
    acc[key].completed += request.status === 'CONCLUIDO' ? 1 : 0;
    acc[key].pending += ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status) ? 1 : 0;
    acc[key].revenue += Number(request.provider_amount || 0);
    acc[key].services.add(request.service_title);
    const currentDate = new Date(acc[key].lastDate || 0).getTime();
    const nextDate = new Date(request.scheduled_at || request.created_at || 0).getTime();
    if (nextDate > currentDate) acc[key].lastDate = request.scheduled_at || request.created_at;
    return acc;
  }, {})).map((client) => ({
    ...client,
    services: Array.from(client.services)
  })).sort((a, b) => b.revenue - a.revenue);
  const visibleClients = clients.filter((client) => {
    if (filter === 'RECORRENTES') return client.requests > 1;
    if (filter === 'PENDENTES') return client.pending > 0;
    return true;
  });

  return (
    <section className="clients-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Carteira de clientes</h2>
            <p>Acompanhe recorrência, receita líquida e status por cliente.</p>
          </div>
          <div className="segmented inline-segmented">
            {[
              ['TODOS', 'Todos'],
              ['RECORRENTES', 'Recorrentes'],
              ['PENDENTES', 'Pendentes']
            ].map(([value, label]) => (
              <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="client-book-grid">
          {visibleClients.map((client) => (
            <article className="client-book-card" key={client.name}>
              <div>
                <span>Cliente</span>
                <strong>{client.name}</strong>
                <small>Último atendimento: {formatDateOnly(client.lastDate)}</small>
              </div>
              <div className="client-book-stats">
                <div><span>Pedidos</span><strong>{client.requests}</strong></div>
                <div><span>Concluídos</span><strong>{client.completed}</strong></div>
                <div><span>Receita</span><strong>{currency.format(client.revenue)}</strong></div>
              </div>
              <small>{client.services.slice(0, 3).join(', ') || 'Sem serviço informado'}</small>
              <button type="button" onClick={() => onNavigate('requests')}>Ver solicitações</button>
            </article>
          ))}
          {visibleClients.length === 0 && <div className="empty compact">Nenhum cliente encontrado neste filtro.</div>}
        </div>
      </section>
    </section>
  );
}

export function ProviderFinanceDashboard({ requests, totals, subscription }) {
  const commissionLabel = subscription ? `${Number(subscription.commission_rate).toFixed(1)}%` : 'Sem plano';
  const statusRows = [
    { label: 'Total líquido a receber', value: requests.length, amount: totals.net, icon: WalletCards },
    { label: 'Taxas da plataforma', value: commissionLabel, amount: totals.fees, icon: Banknote },
    { label: 'Já confirmado', value: totals.paidCount, amount: totals.paidNet, icon: CheckCircle2 },
    { label: 'Pendente de pagamento', value: totals.pendingCount, amount: totals.pendingNet, icon: Clock3 }
  ];

  return (
    <>
      <section className="finance-grid">
        <article className="finance-hero provider-finance-hero">
          <span className="eyebrow"><WalletCards size={16} /> Meu financeiro</span>
          <h3>{currency.format(totals.net)}</h3>
          <p>Valor líquido estimado após desconto das taxas da plataforma.</p>
          <div className="finance-split">
            <div>
              <span>Bruto contratado</span>
              <strong>{currency.format(totals.gross)}</strong>
            </div>
            <div>
              <span>Taxas</span>
              <strong>{currency.format(totals.fees)}</strong>
            </div>
          </div>
        </article>

        <section className="finance-status">
          {statusRows.map((item) => {
            const Icon = item.icon;
            return (
              <article className="finance-status-item" key={item.label}>
                <span className="metric-icon"><Icon size={20} /></span>
                <div>
                  <span>{item.label}</span>
                  <strong>{currency.format(item.amount)}</strong>
                  <small>{item.value}</small>
                </div>
              </article>
            );
          })}
        </section>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Extrato por serviço</h2>
            <p>Veja quanto o cliente pagou, quanto ficou como taxa e quanto será repassado para você.</p>
          </div>
        </div>

        <div className="finance-table">
          {requests.length === 0 ? (
            <div className="empty">Nenhum valor financeiro encontrado.</div>
          ) : (
            requests.map((request) => (
              <article className="finance-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.client_name} - {request.status}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Valor bruto</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Taxa plataforma</span>
                    <strong>{currency.format(request.platform_fee || 0)}</strong>
                    <small>{Number(request.service_fee_rate || 0).toFixed(2)}%</small>
                  </div>
                  <div>
                    <span>Seu repasse</span>
                    <strong>{currency.format(request.provider_amount || 0)}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  <small>{formatPaymentMethod(request.payment_method)}</small>
                  {request.provider_fee_status && request.provider_fee_status !== 'NAO_APLICA' && (
                    <small>Taxa: {formatFeeStatus(request.provider_fee_status)}</small>
                  )}
                  <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : 'Aguardando pagamento'}</small>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}
