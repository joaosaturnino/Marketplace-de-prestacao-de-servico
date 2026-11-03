import { CheckCircle2, ClipboardList, CreditCard, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api.js';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatRequestLimit } from '../../utils/presentation.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ClientPlansDashboard({ planInfo, onChanged }) {
  const [message, setMessage] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const subscription = planInfo.subscription;
  const pendingPlanIds = new Set((planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE').map((billing) => billing.plan_id));
  const pendingBilling = (planInfo.billings || []).find((billing) => billing.status === 'PENDENTE');
  const lockedPlanId = pendingBilling?.plan_id ?? selectedPlanId;
  const used = Number(planInfo.usage?.requests_count || 0);
  const limit = subscription?.max_requests_per_month;
  const selectedPlan = planInfo.plans.find((plan) => plan.id === selectedPlanId);

  async function subscribe(planId) {
    setMessage('');
    setLoadingPlan(planId);

    try {
      const result = await api('/plans/subscribe', {
        method: 'POST',
        body: JSON.stringify({ planId })
      });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  async function cancelPendingPlan() {
    if (!pendingBilling) return;
    setMessage('');
    setLoadingPlan(pendingBilling.plan_id);

    try {
      const result = await api(`/plans/billing/${pendingBilling.id}/cancel`, { method: 'PATCH' });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <section className="plans-overview">
        <article className="plan-current">
          <span className="eyebrow"><ShieldCheck size={16} /> Plano do cliente</span>
          <h3>{subscription?.name || 'Cliente Gratuito'}</h3>
          <p>
            {subscription
              ? `${currency.format(subscription.monthly_price)} por mês com ${formatRequestLimit(limit)}.`
              : 'O cliente inicia no plano gratuito para contratar serviços pela plataforma.'}
          </p>
          <div className="plan-current-grid">
            <div>
              <span>Uso no mês</span>
              <strong>{limit === null || limit === undefined ? `${used} solicitações` : `${used} de ${limit}`}</strong>
            </div>
            <div>
              <span>Suporte</span>
              <strong>{subscription?.support_level || 'Central de ajuda'}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-title">
            <h3>Benefícios para contratar</h3>
            <CreditCard size={18} />
          </div>
          <div className="stack">
            <div className="list-item">
              <div>
                <strong>Mais solicitações</strong>
                <span>Planos pagos ampliam o volume mensal de contratações.</span>
              </div>
            </div>
            <div className="list-item">
              <div>
                <strong>Pagamentos no sistema</strong>
                <span>PIX, crédito, débito e dinheiro ficam registrados no histórico.</span>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Planos para clientes</h2>
            <p>Escolha o limite mensal adequado para sua rotina de contratação.</p>
          </div>
        </div>

        {selectedPlan && (
          <div className="plan-selection-bar">
            <div>
              <span className="eyebrow"><CheckCircle2 size={16} /> Plano selecionado</span>
              <strong>{selectedPlan.name}</strong>
              <small>{currency.format(selectedPlan.monthly_price)} por mês</small>
            </div>
            <div className="plan-selection-actions">
              <button type="button" onClick={() => setSelectedPlanId(null)}>Trocar plano</button>
              <button className="primary" type="button" disabled={loadingPlan === selectedPlan.id} onClick={() => subscribe(selectedPlan.id)}>
                {loadingPlan === selectedPlan.id ? 'Gerando boleto...' : Number(selectedPlan.monthly_price) > 0 ? 'Confirmar e gerar boleto' : 'Confirmar plano gratuito'}
              </button>
            </div>
          </div>
        )}

        <div className="plans-grid">
          {planInfo.plans.map((plan) => {
            const isCurrent = subscription?.id === plan.id;
            const isSelected = selectedPlanId === plan.id;
            const exceedsRequestLimit = plan.max_requests_per_month !== null && plan.max_requests_per_month !== undefined && used >= Number(plan.max_requests_per_month);
            const hasPendingBilling = pendingPlanIds.has(plan.id);
            const isPendingPlan = pendingBilling?.plan_id === plan.id;
            const blockedByPendingPlan = lockedPlanId && lockedPlanId !== plan.id;
            return (
              <article className={`plan-card ${isCurrent ? 'chosen' : isSelected ? 'selected' : isPendingPlan ? 'pending' : ''}`} key={plan.id}>
                <div className="plan-card-head">
                  <span>{isCurrent ? 'Plano atual' : isPendingPlan ? 'Aguardando pagamento' : isSelected ? 'Selecionado' : blockedByPendingPlan ? 'Indisponível' : 'Disponível'}</span>
                  <StatusBadge value={plan.is_active ? 'ATIVO' : 'PAUSADO'} />
                </div>
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className="plan-price">
                  <strong>{currency.format(plan.monthly_price)}</strong>
                  <span>/ mês</span>
                </div>
                <div className="plan-features">
                  <span><ClipboardList size={16} /> {formatRequestLimit(plan.max_requests_per_month)}</span>
                  <span><CreditCard size={16} /> PIX, boleto, crédito, débito e dinheiro</span>
                  <span><ShieldCheck size={16} /> {plan.support_level}</span>
                </div>
                {exceedsRequestLimit && <small className="plan-warning">Limite de {plan.max_requests_per_month} solicitações por mês atingido. Você já utilizou {used}.</small>}
                {hasPendingBilling && <small className="plan-pending">Plano selecionado. Aguardando confirmação do pagamento.</small>}
                <button className={isPendingPlan ? 'danger' : isCurrent ? 'primary selected-plan-button' : isSelected ? 'ghost' : exceedsRequestLimit || blockedByPendingPlan ? 'ghost' : 'primary'} type="button" disabled={isCurrent || exceedsRequestLimit || blockedByPendingPlan || (hasPendingBilling && loadingPlan === plan.id)} onClick={isPendingPlan ? cancelPendingPlan : () => setSelectedPlanId(plan.id)}>
                  {isPendingPlan ? (loadingPlan === plan.id ? 'Cancelando...' : 'Cancelar plano') : isCurrent ? 'Plano atual' : isSelected ? 'Selecionado' : exceedsRequestLimit ? 'Limite mensal atingido' : blockedByPendingPlan ? 'Indisponível enquanto houver plano selecionado' : 'Selecionar plano'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
