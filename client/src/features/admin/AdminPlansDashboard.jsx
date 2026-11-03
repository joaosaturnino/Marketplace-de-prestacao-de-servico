import { Banknote, BriefcaseBusiness, ClipboardList, Clock3, Pencil, Plus, ReceiptText, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api.js';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPlanLimit(value) {
  return value === null || value === undefined ? 'Serviços ilimitados' : `${value} serviços`;
}

function formatRequestLimit(value) {
  return value === null || value === undefined ? 'Solicitações ilimitadas' : `${value} solicitações por mês`;
}

function formatLateFee(value) {
  return `${Number(value || 0).toFixed(2)}%`;
}

export function AdminPlansDashboard({ planSummary, onChanged }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    targetRole: 'PRESTADOR',
    monthlyPrice: '',
    commissionRate: '',
    lateFeeRate: '2',
    billingDueDays: '3',
    maxServices: '',
    maxRequestsPerMonth: '',
    supportLevel: ''
  });
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const totals = planSummary.totals || {};

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetPlanForm(targetRole = form.targetRole) {
    setEditingPlanId(null);
    setForm({
      name: '',
      description: '',
      targetRole,
      monthlyPrice: '',
      commissionRate: '',
      lateFeeRate: '2',
      billingDueDays: '3',
      maxServices: '',
      maxRequestsPerMonth: '',
      supportLevel: ''
    });
  }

  function startEditPlan(plan) {
    setEditingPlanId(plan.id);
    setForm({
      name: plan.name || '',
      description: plan.description || '',
      targetRole: plan.target_role || 'PRESTADOR',
      monthlyPrice: plan.monthly_price ?? '',
      commissionRate: plan.commission_rate ?? '',
      lateFeeRate: plan.late_fee_rate ?? '0',
      billingDueDays: plan.billing_due_days ?? '3',
      maxServices: plan.max_services ?? '',
      maxRequestsPerMonth: plan.max_requests_per_month ?? '',
      supportLevel: plan.support_level || ''
    });
  }

  async function createPlan(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const result = await api(editingPlanId ? `/plans/${editingPlanId}` : '/plans', {
        method: editingPlanId ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      resetPlanForm(form.targetRole);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePlan(plan) {
    setMessage('');

    try {
      const result = await api(`/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !plan.is_active })
      });
      setMessage(result.message);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <section className="finance-grid">
        <article className="finance-hero plans-hero">
          <span className="eyebrow"><ShieldCheck size={16} /> Receita de planos</span>
          <h3>{currency.format(totals.monthly_recurring_revenue || 0)}</h3>
          <p>Receita mensal prevista considerando apenas assinaturas ativas dos prestadores.</p>
          <div className="finance-split">
            <div>
              <span>Assinaturas ativas</span>
              <strong>{totals.active_subscriptions || 0}</strong>
            </div>
            <div>
              <span>Planos ativos</span>
              <strong>{totals.active_plans || 0}</strong>
            </div>
          </div>
          <div className="finance-split">
            <div>
              <span>Planos prestador</span>
              <strong>{totals.provider_plans || 0}</strong>
            </div>
            <div>
              <span>Planos cliente</span>
              <strong>{totals.client_plans || 0}</strong>
            </div>
          </div>
        </article>

        <form className="panel plan-form" onSubmit={createPlan}>
          <div className="panel-title">
            <h3>{editingPlanId ? 'Editar plano' : 'Novo plano'}</h3>
            <Plus size={18} />
          </div>
          <div className="form-grid">
            <label>
              Nome
              <input value={form.name} onChange={(event) => update('name', event.target.value)} />
            </label>
            <label>
              Público
              <select value={form.targetRole} onChange={(event) => update('targetRole', event.target.value)}>
                <option value="PRESTADOR">Prestador</option>
                <option value="CLIENTE">Cliente</option>
              </select>
            </label>
          </div>
          <label>
            Mensalidade
            <input type="number" min="0" step="0.01" value={form.monthlyPrice} onChange={(event) => update('monthlyPrice', event.target.value)} />
          </label>
          <label>
            Descrição
            <input value={form.description} onChange={(event) => update('description', event.target.value)} />
          </label>
          <div className="form-grid">
            <label>
              Taxa prestador %
              <input type="number" min="0" max="100" step="0.01" value={form.commissionRate} onChange={(event) => update('commissionRate', event.target.value)} disabled={form.targetRole === 'CLIENTE'} />
            </label>
            <label>
              Limite serviços
              <input type="number" min="1" value={form.maxServices} onChange={(event) => update('maxServices', event.target.value)} placeholder="Ilimitado" disabled={form.targetRole === 'CLIENTE'} />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Multa por vencimento %
              <input type="number" min="0" max="100" step="0.01" value={form.lateFeeRate} onChange={(event) => update('lateFeeRate', event.target.value)} />
            </label>
            <label>
              Vencimento boleto
              <input type="number" min="1" max="90" step="1" value={form.billingDueDays} onChange={(event) => update('billingDueDays', event.target.value)} />
            </label>
          </div>
          <div className="form-note">
            <strong>Regra dos boletos do plano</strong>
            <span>Novos boletos vencem em {form.billingDueDays || 3} dias e mostram multa de {formatLateFee(form.lateFeeRate)} após o vencimento.</span>
          </div>
          <label>
            Limite solicitações mensais
            <input type="number" min="1" value={form.maxRequestsPerMonth} onChange={(event) => update('maxRequestsPerMonth', event.target.value)} placeholder="Ilimitado" disabled={form.targetRole === 'PRESTADOR'} />
          </label>
          <label>
            Nível de suporte
            <input value={form.supportLevel} onChange={(event) => update('supportLevel', event.target.value)} />
          </label>
          <div className="modal-actions">
            {editingPlanId && <button type="button" onClick={() => resetPlanForm()}>Cancelar edição</button>}
            <button className="primary" type="submit" disabled={saving}>
              {saving ? 'Salvando...' : editingPlanId ? 'Salvar plano' : 'Criar plano'}
            </button>
          </div>
        </form>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Carteira de planos</h2>
            <p>Controle comercial para prestadores, incluindo mensalidade, comissão, limite e adesão.</p>
          </div>
        </div>

        <div className="plans-grid admin-plans-grid">
          {planSummary.plans.map((plan) => (
            <article className={`plan-card ${plan.is_active ? '' : 'muted'}`} key={plan.id}>
              <div className="plan-card-head">
                <span>{plan.target_role === 'CLIENTE' ? 'Cliente' : 'Prestador'} - {plan.active_subscriptions} assinantes</span>
                <StatusBadge value={plan.is_active ? 'ATIVO' : 'PAUSADO'} />
              </div>
              <h3>{plan.name}</h3>
              <p>{plan.description}</p>
              <div className="plan-price">
                <strong>{currency.format(plan.monthly_price)}</strong>
                <span>/ mês</span>
              </div>
              <div className="plan-features">
                <span><Banknote size={16} /> {Number(plan.commission_rate).toFixed(1)}% por serviço</span>
                <span><ReceiptText size={16} /> Vence em {plan.billing_due_days || 3} dias</span>
                <span><Clock3 size={16} /> Multa {formatLateFee(plan.late_fee_rate)}</span>
                <span><BriefcaseBusiness size={16} /> {formatPlanLimit(plan.max_services)}</span>
                <span><ClipboardList size={16} /> {formatRequestLimit(plan.max_requests_per_month)}</span>
                <span><ReceiptText size={16} /> {currency.format(plan.monthly_recurring_revenue || 0)} mensais</span>
                <span><ShieldCheck size={16} /> {plan.support_level}</span>
              </div>
              <div className="card-actions">
                <button type="button" onClick={() => startEditPlan(plan)}>
                  <Pencil size={16} /> Editar
                </button>
                <button type="button" onClick={() => togglePlan(plan)}>
                  {plan.is_active ? 'Pausar plano' : 'Ativar plano'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

