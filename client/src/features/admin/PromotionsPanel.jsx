import { CalendarRange, Percent, Plus, Save, Tag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner, MetricCard, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

const emptyForm = {
  code: '', description: '', discountType: 'PERCENTUAL', discountValue: '', minimumOrderValue: '0', maximumDiscount: '',
  usageLimit: '', perUserLimit: '1', startsAt: '', endsAt: '', isActive: true
};

function toInputDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function money(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
}

export function PromotionsPanel() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  async function load() {
    setRefreshing(true);
    try {
      setRows(await api('/promotions'));
      setLastUpdated(new Date());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  const metrics = useMemo(() => ({
    active: rows.filter((item) => item.is_active).length,
    uses: rows.reduce((sum, item) => sum + Number(item.redemptions_count || 0), 0),
    discounts: rows.reduce((sum, item) => sum + Number(item.granted_discount || 0), 0)
  }), [rows]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function edit(item) {
    setEditingId(item.id);
    setForm({
      code: item.code,
      description: item.description,
      discountType: item.discount_type,
      discountValue: String(item.discount_value),
      minimumOrderValue: String(item.minimum_order_value || 0),
      maximumDiscount: item.maximum_discount === null ? '' : String(item.maximum_discount),
      usageLimit: item.usage_limit === null ? '' : String(item.usage_limit),
      perUserLimit: String(item.per_user_limit || 1),
      startsAt: toInputDate(item.starts_at),
      endsAt: toInputDate(item.ends_at),
      isActive: Boolean(item.is_active)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const result = await api(editingId ? `/promotions/${editingId}` : '/promotions', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      cancelEdit();
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item) {
    try {
      const result = await api(`/promotions/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          code: item.code, description: item.description, discountType: item.discount_type, discountValue: item.discount_value,
          minimumOrderValue: item.minimum_order_value, maximumDiscount: item.maximum_discount, usageLimit: item.usage_limit,
          perUserLimit: item.per_user_limit, startsAt: item.starts_at, endsAt: item.ends_at, isActive: !item.is_active
        })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      <DashboardPageHeader icon={Percent} eyebrow="Comercial" title="Cupons e campanhas" description="Crie incentivos com período, pedido mínimo, teto e limites de utilização." lastUpdated={lastUpdated} refreshing={refreshing} onRefresh={load} />
      <MessageBanner message={message} />
      <div className="metrics-grid promotion-metrics">
        <MetricCard label="Campanhas ativas" value={metrics.active} icon={Percent} />
        <MetricCard label="Utilizações" value={metrics.uses} icon={Tag} />
        <MetricCard label="Descontos concedidos" value={money(metrics.discounts)} icon={CalendarRange} />
      </div>

      <div className="promotions-layout">
        <form className="section active-section promotion-form" onSubmit={submit}>
          <div className="section-heading compact-heading"><div><h2>{editingId ? 'Editar campanha' : 'Nova campanha'}</h2><p>As regras são verificadas novamente no momento da contratação.</p></div>{editingId ? <StatusBadge value="EM EDIÇÃO" /> : <Plus size={20} />}</div>
          <div className="form-grid">
            <label>Código<input required minLength="3" maxLength="40" value={form.code} onChange={(event) => update('code', event.target.value.toUpperCase())} placeholder="BEMVINDO20" /></label>
            <label>Tipo<select value={form.discountType} onChange={(event) => update('discountType', event.target.value)}><option value="PERCENTUAL">Percentual</option><option value="FIXO">Valor fixo</option></select></label>
          </div>
          <label>Descrição<input required maxLength="255" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="20% na primeira contratação" /></label>
          <div className="form-grid">
            <label>Desconto<input required type="number" min="0.01" max={form.discountType === 'PERCENTUAL' ? '100' : undefined} step="0.01" value={form.discountValue} onChange={(event) => update('discountValue', event.target.value)} /></label>
            <label>Pedido mínimo<input type="number" min="0" step="0.01" value={form.minimumOrderValue} onChange={(event) => update('minimumOrderValue', event.target.value)} /></label>
            <label>Teto do desconto<input type="number" min="0.01" step="0.01" value={form.maximumDiscount} onChange={(event) => update('maximumDiscount', event.target.value)} placeholder="Sem teto" /></label>
          </div>
          <div className="form-grid">
            <label>Limite total<input type="number" min="1" step="1" value={form.usageLimit} onChange={(event) => update('usageLimit', event.target.value)} placeholder="Ilimitado" /></label>
            <label>Por cliente<input required type="number" min="1" step="1" value={form.perUserLimit} onChange={(event) => update('perUserLimit', event.target.value)} /></label>
          </div>
          <div className="form-grid">
            <label>Início<input type="datetime-local" value={form.startsAt} onChange={(event) => update('startsAt', event.target.value)} /></label>
            <label>Fim<input type="datetime-local" value={form.endsAt} onChange={(event) => update('endsAt', event.target.value)} /></label>
          </div>
          <label className="toggle-line"><input type="checkbox" checked={form.isActive} onChange={(event) => update('isActive', event.target.checked)} /><span>Campanha ativa</span></label>
          <div className="form-actions"><button className="primary" disabled={saving} type="submit"><Save size={17} /> {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar campanha'}</button>{editingId ? <button type="button" onClick={cancelEdit}>Cancelar edição</button> : null}</div>
        </form>

        <section className="section active-section">
          <div className="section-heading compact-heading"><div><h2>Campanhas cadastradas</h2><p>{rows.length} cupom(ns) com histórico preservado.</p></div></div>
          <PaginatedList
            items={rows}
            className="promotion-list"
            label="Paginação de campanhas"
            emptyContent={<div className="empty">Nenhuma campanha cadastrada.</div>}
            renderItem={(item) => (
              <article className={`promotion-card ${item.is_active ? 'is-active' : ''}`} key={item.id}>
                <div className="promotion-code"><Tag size={16} /><strong>{item.code}</strong></div>
                <div className="promotion-copy"><strong>{item.description}</strong><span>{item.discount_type === 'FIXO' ? money(item.discount_value) : `${Number(item.discount_value).toFixed(2)}%`} de desconto · mínimo {money(item.minimum_order_value)}</span><small>{Number(item.redemptions_count || 0)} uso(s) · {money(item.granted_discount)} concedidos</small></div>
                <StatusBadge value={item.is_active ? 'ATIVO' : 'INATIVO'} />
                <div className="promotion-actions"><button type="button" onClick={() => edit(item)}>Editar</button><button type="button" onClick={() => toggle(item)}>{item.is_active ? 'Pausar' : 'Ativar'}</button></div>
              </article>
            )}
          />
        </section>
      </div>
    </>
  );
}
