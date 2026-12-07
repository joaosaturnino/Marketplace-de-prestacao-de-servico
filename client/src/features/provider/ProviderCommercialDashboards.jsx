import { Banknote, BriefcaseBusiness, CheckCircle2, ClipboardList, Clock3, ReceiptText, Save, ShieldCheck, Star, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { formatPaymentMethod } from '../../utils/commerce.js';
import { formatPlanLimit } from '../../utils/presentation.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProviderPlansDashboard({ planInfo, onChanged }) {
  const [message, setMessage] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const subscription = planInfo.subscription;
  const pendingPlanIds = new Set((planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE').map((billing) => billing.plan_id));
  const pendingBilling = (planInfo.billings || []).find((billing) => billing.status === 'PENDENTE');
  const lockedPlanId = pendingBilling?.plan_id ?? selectedPlanId;
  const usageCount = Number(planInfo.usage?.services_count || 0);
  const usageLimit = subscription?.max_services;
  const usageLabel = usageLimit === null || usageLimit === undefined ? `${usageCount} publicados` : `${usageCount} de ${usageLimit} serviços`;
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
          <span className="eyebrow"><ShieldCheck size={16} /> Assinatura ativa</span>
          <h3>{subscription?.name || 'Nenhum plano ativo'}</h3>
          <p>
            {subscription
              ? `${currency.format(subscription.monthly_price)} por mês com taxa de ${Number(subscription.commission_rate).toFixed(1)}% por contratação.`
              : 'Escolha um plano para publicar serviços e liberar a operação financeira.'}
          </p>
          <div className="plan-current-grid">
            <div>
              <span>Uso atual</span>
              <strong>{usageLabel}</strong>
            </div>
            <div>
              <span>Suporte</span>
              <strong>{subscription?.support_level || '-'}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-title">
            <h3>Como o plano afeta o financeiro</h3>
            <Banknote size={18} />
          </div>
          <div className="stack">
            <div className="list-item">
              <div>
                <strong>Taxa por serviço</strong>
                <span>Aplicada automaticamente quando o cliente contrata um serviço.</span>
              </div>
              <strong>{subscription ? `${Number(subscription.commission_rate).toFixed(1)}%` : '-'}</strong>
            </div>
            <div className="list-item">
              <div>
                <strong>Limite de publicação</strong>
                <span>Controla quantos serviços o prestador pode manter cadastrados.</span>
              </div>
              <strong>{usageLimit ?? 'Ilimitado'}</strong>
            </div>
          </div>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Planos disponíveis</h2>
            <p>Compare mensalidade, taxa da plataforma, limite de serviços e suporte.</p>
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
            const exceedsServiceLimit = plan.max_services !== null && plan.max_services !== undefined && usageCount > Number(plan.max_services);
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
                  <span><Banknote size={16} /> {Number(plan.commission_rate).toFixed(1)}% de taxa</span>
                  <span><BriefcaseBusiness size={16} /> {formatPlanLimit(plan.max_services)}</span>
                  <span><ShieldCheck size={16} /> {plan.support_level}</span>
                </div>
                {exceedsServiceLimit && <small className="plan-warning">Limite de {plan.max_services} serviços. Você usa {usageCount}.</small>}
                {hasPendingBilling && <small className="plan-pending">Plano selecionado. Aguardando confirmação do pagamento.</small>}
                <button className={isPendingPlan ? 'danger' : isCurrent ? 'primary selected-plan-button' : isSelected ? 'ghost' : exceedsServiceLimit || blockedByPendingPlan ? 'ghost' : 'primary'} type="button" disabled={isCurrent || exceedsServiceLimit || blockedByPendingPlan || (hasPendingBilling && loadingPlan === plan.id)} onClick={isPendingPlan ? cancelPendingPlan : () => setSelectedPlanId(plan.id)}>
                  {isPendingPlan ? (loadingPlan === plan.id ? 'Cancelando...' : 'Cancelar plano') : isCurrent ? 'Plano atual' : isSelected ? 'Selecionado' : exceedsServiceLimit ? 'Indisponível para seu uso' : blockedByPendingPlan ? 'Indisponível enquanto houver plano selecionado' : 'Selecionar plano'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function ProviderPayoutDashboard({ payoutInfo, onChanged }) {
  const [accountForm, setAccountForm] = useState(() => ({
    payoutMethod: payoutInfo.account?.payout_method || 'PIX',
    pixKey: payoutInfo.account?.pix_key || '',
    bankName: payoutInfo.account?.bank_name || '',
    agency: payoutInfo.account?.agency || '',
    accountNumber: payoutInfo.account?.account_number || '',
    accountType: payoutInfo.account?.account_type || 'CORRENTE',
    holderName: payoutInfo.account?.holder_name || '',
    document: payoutInfo.account?.document || ''
  }));
  const [withdrawForm, setWithdrawForm] = useState({ amount: '' });
  const [message, setMessage] = useState('');
  const [historyFilter, setHistoryFilter] = useState('TODOS');
  const [savingAccount, setSavingAccount] = useState(false);
  const [requestingWithdrawal, setRequestingWithdrawal] = useState(false);
  const [accountDirty, setAccountDirty] = useState(false);
  const balance = payoutInfo.balance || { available_amount: 0, pending_fee_amount: 0 };
  const availableAmount = Number(balance.available_amount || 0);
  const pendingFeeAmount = Number(balance.pending_fee_amount || 0);
  const savedAccount = payoutInfo.account;
  const withdrawals = payoutInfo.withdrawals || [];
  const amount = Number(String(withdrawForm.amount).replace(',', '.'));
  const canRequestWithdrawal = Boolean(savedAccount) && !accountDirty && availableAmount > 0 && pendingFeeAmount <= 0;
  const validWithdrawalAmount = Number.isFinite(amount) && amount > 0 && amount <= availableAmount;
  const visibleWithdrawals = withdrawals.filter((withdrawal) => {
    if (historyFilter === 'ABERTOS') return ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status);
    if (historyFilter === 'FINALIZADOS') return ['PAGO', 'RECUSADO'].includes(withdrawal.status);
    return true;
  });
  const accountFormIsValid = accountForm.payoutMethod === 'PIX'
    ? Boolean(accountForm.pixKey.trim())
    : Boolean(accountForm.bankName.trim() && accountForm.agency.trim() && accountForm.accountNumber.trim());

  useEffect(() => {
    if (accountDirty) return;
    setAccountForm({
      payoutMethod: payoutInfo.account?.payout_method || 'PIX',
      pixKey: payoutInfo.account?.pix_key || '',
      bankName: payoutInfo.account?.bank_name || '',
      agency: payoutInfo.account?.agency || '',
      accountNumber: payoutInfo.account?.account_number || '',
      accountType: payoutInfo.account?.account_type || 'CORRENTE',
      holderName: payoutInfo.account?.holder_name || '',
      document: payoutInfo.account?.document || ''
    });
  }, [payoutInfo.account, accountDirty]);

  function updateAccount(field, value) {
    setAccountDirty(true);
    setAccountForm((current) => ({ ...current, [field]: value }));
  }

  async function saveAccount(event) {
    event.preventDefault();
    setMessage('');
    if (!accountFormIsValid) {
      setMessage(accountForm.payoutMethod === 'PIX'
        ? 'Informe a chave PIX para salvar a conta.'
        : 'Informe banco, agência e conta para salvar os dados bancários.');
      return;
    }

    setSavingAccount(true);
    try {
      const result = await api('/payouts/account', {
        method: 'PATCH',
        body: JSON.stringify(accountForm)
      });
      setMessage(result.message);
      setAccountDirty(false);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSavingAccount(false);
    }
  }

  async function withdraw(event) {
    event.preventDefault();
    setMessage('');
    if (!savedAccount) {
      setMessage('Cadastre e salve uma conta de recebimento antes de solicitar o saque.');
      return;
    }
    if (pendingFeeAmount > 0) {
      setMessage('Há taxas pendentes que precisam ser compensadas antes de solicitar um saque.');
      return;
    }
    if (!validWithdrawalAmount) {
      setMessage(amount > availableAmount
        ? 'O valor informado é maior que o saldo disponível.'
        : 'Informe um valor válido para solicitar o saque.');
      return;
    }

    setRequestingWithdrawal(true);
    try {
      const result = await api('/payouts/withdraw', {
        method: 'POST',
        body: JSON.stringify({ amount, method: savedAccount.payout_method })
      });
      setMessage(result.message);
      setWithdrawForm({ amount: '' });
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRequestingWithdrawal(false);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') || message.includes('salvos') ? 'notice' : 'error'}>{message}</div>}

      <section className="finance-grid">
        <article className="finance-hero provider-finance-hero">
          <span className="eyebrow"><Banknote size={16} /> Saldo do prestador</span>
          <h3>{currency.format(availableAmount)}</h3>
          <p>Valor disponível para saque após pagamentos feitos pelo sistema e compensação de taxas pendentes.</p>
          <div className="finance-split">
            <div>
              <span>Taxa pendente</span>
              <strong>{currency.format(pendingFeeAmount)}</strong>
            </div>
            <div>
              <span>Saques solicitados</span>
              <strong>{withdrawals.length}</strong>
            </div>
          </div>
        </article>

        <form className="panel" onSubmit={withdraw}>
          <div className="panel-title">
            <h3>Solicitar saque</h3>
            <span className="payout-account-method">
              <WalletCards size={16} />
              {savedAccount?.payout_method === 'CONTA_BANCARIA' ? 'Conta bancária' : savedAccount ? 'PIX' : 'Sem conta'}
            </span>
          </div>
          <label>
            Valor do saque
            <input
              type="number"
              min="0.01"
              max={availableAmount}
              step="0.01"
              inputMode="decimal"
              value={withdrawForm.amount}
              onChange={(event) => setWithdrawForm({ amount: event.target.value })}
              placeholder="0,00"
              aria-describedby="payout-available-balance"
            />
          </label>
          <div className="payout-available-line" id="payout-available-balance">
            <span>Disponível para saque</span>
            <strong>{currency.format(availableAmount)}</strong>
            <button type="button" className="ghost" disabled={!availableAmount} onClick={() => setWithdrawForm({ amount: availableAmount.toFixed(2) })}>
              Usar saldo disponível
            </button>
          </div>
          {pendingFeeAmount > 0 ? (
            <div className="payout-notice payout-notice-warning">Regularize as taxas pendentes para liberar novos saques.</div>
          ) : accountDirty ? (
            <div className="payout-notice payout-notice-warning">Salve as alterações da conta de recebimento antes de solicitar o saque.</div>
          ) : !savedAccount ? (
            <div className="payout-notice">Cadastre primeiro uma conta de recebimento para continuar.</div>
          ) : null}
          <button className="primary" type="submit" disabled={!canRequestWithdrawal || !validWithdrawalAmount || requestingWithdrawal}>
            {requestingWithdrawal ? 'Enviando solicitação...' : 'Solicitar saque'}
          </button>
        </form>
      </section>

      <section className="split">
        <form className="panel payout-account-form" onSubmit={saveAccount}>
          <div className="panel-title">
            <div>
              <h3>Dados de recebimento</h3>
              <p>O administrador usará estes dados para processar o repasse.</p>
            </div>
            {savedAccount ? <span className="payout-account-saved"><CheckCircle2 size={15} /> Cadastrada</span> : <span className="payout-account-missing"><Clock3 size={15} /> Pendente</span>}
          </div>
          <label>
            Destino do saque
            <select value={accountForm.payoutMethod} onChange={(event) => updateAccount('payoutMethod', event.target.value)}>
              <option value="PIX">PIX</option>
              <option value="CONTA_BANCARIA">Conta bancária</option>
            </select>
          </label>
          {accountForm.payoutMethod === 'PIX' ? (
            <label>
              Chave PIX
              <input value={accountForm.pixKey} onChange={(event) => updateAccount('pixKey', event.target.value)} />
            </label>
          ) : (
            <>
              <label>
                Banco
                <input value={accountForm.bankName} onChange={(event) => updateAccount('bankName', event.target.value)} />
              </label>
              <div className="form-grid">
                <label>
                  Agência
                  <input value={accountForm.agency} onChange={(event) => updateAccount('agency', event.target.value)} />
                </label>
                <label>
                  Conta
                  <input value={accountForm.accountNumber} onChange={(event) => updateAccount('accountNumber', event.target.value)} />
                </label>
              </div>
              <label>
                Tipo de conta
                <select value={accountForm.accountType} onChange={(event) => updateAccount('accountType', event.target.value)}>
                  <option value="CORRENTE">Corrente</option>
                  <option value="POUPANCA">Poupança</option>
                </select>
              </label>
            </>
          )}
          <div className="form-grid">
            <label>
              Titular
              <input value={accountForm.holderName} onChange={(event) => updateAccount('holderName', event.target.value)} />
            </label>
            <label>
              CPF/CNPJ
              <input value={accountForm.document} onChange={(event) => updateAccount('document', event.target.value)} />
            </label>
          </div>
          <button className="primary" type="submit" disabled={savingAccount || !accountFormIsValid}>
            <Save size={16} /> {savingAccount ? 'Salvando dados...' : 'Salvar dados de recebimento'}
          </button>
        </form>

        <section className="panel payout-history-panel">
          <div className="panel-title">
            <h3>Histórico de saques</h3>
            <ReceiptText size={18} />
          </div>
          <div className="payout-history-filters" role="group" aria-label="Filtrar histórico de saques">
            {[
              ['TODOS', 'Todos'],
              ['ABERTOS', 'Em andamento'],
              ['FINALIZADOS', 'Finalizados']
            ].map(([value, label]) => (
              <button key={value} type="button" className={historyFilter === value ? 'active' : ''} aria-pressed={historyFilter === value} onClick={() => setHistoryFilter(value)}>
                {label}
              </button>
            ))}
          </div>
          <PaginatedList
            items={visibleWithdrawals}
            className="stack"
            label="Paginação do histórico de saques"
            emptyContent={<div className="empty compact">{withdrawals.length ? 'Nenhum saque neste filtro.' : 'Nenhum saque solicitado até o momento.'}</div>}
            renderItem={(withdrawal) => (
                <div className="list-item payout-history-item" key={withdrawal.id}>
                  <div className="payout-history-copy">
                    <strong>{currency.format(withdrawal.amount || 0)}</strong>
                    <span>{formatPaymentMethod(withdrawal.method)}</span>
                    <small>{formatCell('created_at', withdrawal.created_at)}</small>
                  </div>
                  <StatusBadge value={withdrawal.status} />
                </div>
            )}
          />
        </section>
      </section>
    </>
  );
}

export function ProviderReviewsDashboard({ reviews }) {
  const average = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : 0;

  return (
    <>
      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><Star size={21} /></span>
          <span>Média geral</span>
          <strong>{average ? average.toFixed(1) : '-'}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ClipboardList size={21} /></span>
          <span>Avaliações recebidas</span>
          <strong>{reviews.length}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ShieldCheck size={21} /></span>
          <span>Notas 4 ou 5</span>
          <strong>{reviews.filter((review) => Number(review.rating) >= 4).length}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Comentários recentes</h2>
            <p>Use o feedback dos clientes para melhorar atendimento, pontualidade e descrição dos serviços.</p>
          </div>
        </div>

        <PaginatedList
          items={reviews}
          className="review-grid"
          label="Paginação das avaliações"
          emptyContent={<div className="empty">Nenhuma avaliação recebida ainda.</div>}
          renderItem={(review) => (
              <article className="review-card" key={review.id}>
                <div className="review-head">
                  <span className="rating-pill"><Star size={15} /> {review.rating}/5</span>
                  <small>{formatCell('created_at', review.created_at)}</small>
                </div>
                <h3>{review.service_title}</h3>
                <p>{review.comment || 'Cliente não deixou comentário.'}</p>
                <span>{review.client_name}</span>
              </article>
          )}
        />
      </section>
    </>
  );
}
