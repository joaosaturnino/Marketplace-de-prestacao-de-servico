import { CalendarClock, MapPin, Save, Settings2, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

const weekDays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const defaultSlots = weekDays.map((_, weekday) => ({ weekday, startTime: '08:00', endTime: '18:00', isActive: weekday > 0 && weekday < 6 }));

function dateTimeLocalValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function formatAvailabilityBlockDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('pt-BR');
}

function useRefreshState(load) {
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  async function refresh() {
    setRefreshing(true);
    setMessage('');
    try {
      await load();
      setLastUpdated(new Date());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRefreshing(false);
    }
  }

  return { lastUpdated, refreshing, message, setMessage, refresh, setLastUpdated };
}

export function ClientAddressesPanel() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ label: '', address: '', city: '', state: '', zipCode: '', isDefault: false });
  const [saving, setSaving] = useState(false);
  async function load() {
    setAddresses(await api('/workspace/addresses'));
  }
  const refreshState = useRefreshState(load);

  useEffect(() => {
    load().then(() => refreshState.setLastUpdated(new Date())).catch((error) => refreshState.setMessage(error.message));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    refreshState.setMessage('');
    try {
      const result = await api('/workspace/addresses', { method: 'POST', body: JSON.stringify(form) });
      setForm({ label: '', address: '', city: '', state: '', zipCode: '', isDefault: false });
      refreshState.setMessage(result.message);
      await load();
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function runAction(path, method) {
    refreshState.setMessage('');
    try {
      const result = await api(path, { method });
      refreshState.setMessage(result.message);
      await load();
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    }
  }

  return (
    <>
      <DashboardPageHeader icon={MapPin} eyebrow="Conta do cliente" title="Meus endereços" description="Salve locais de atendimento e escolha o endereço principal para novas contratações." {...refreshState} onRefresh={refreshState.refresh} />
      <MessageBanner message={refreshState.message} />
      <div className="workspace-tool-layout">
        <section className="section active-section">
          <div className="section-heading compact-heading"><div><h2>Endereços salvos</h2><p>{addresses.length} local(is) disponível(is) para contratação.</p></div></div>
          <PaginatedList
            items={addresses}
            className="address-list"
            label="Paginação dos endereços salvos"
            emptyContent={<div className="empty">Nenhum endereço salvo. Cadastre o primeiro local ao lado.</div>}
            renderItem={(item) => (
              <article className="address-row" key={item.id}>
                <span className="address-icon"><MapPin size={18} /></span>
                <div><span>{item.label}</span><strong>{item.address}</strong><small>{item.city} - {item.state}{item.zip_code ? ` · CEP ${item.zip_code}` : ''}</small></div>
                <div className="address-actions">
                  {item.is_default ? <span className="default-label"><Star size={13} /> Principal</span> : <button type="button" onClick={() => runAction(`/workspace/addresses/${item.id}/default`, 'PATCH')}>Definir principal</button>}
                  <button className="icon-only danger" type="button" onClick={() => runAction(`/workspace/addresses/${item.id}`, 'DELETE')} title="Remover endereço" aria-label={`Remover endereço ${item.label}`}><Trash2 size={16} /></button>
                </div>
              </article>
            )}
          />
        </section>

        <form className="section workspace-tool-form" onSubmit={submit}>
          <div className="section-heading compact-heading"><div><h2>Novo endereço</h2><p>Informe o local onde o serviço será realizado.</p></div></div>
          <label>Apelido<input required maxLength="60" placeholder="Casa, trabalho..." value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} /></label>
          <label>Endereço completo<input required maxLength="180" placeholder="Rua, número e complemento" value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} /></label>
          <div className="form-row">
            <label>Cidade<input required maxLength="90" value={form.city} onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))} /></label>
            <label>UF<input required maxLength="2" value={form.state} onChange={(event) => setForm((current) => ({ ...current, state: event.target.value.toUpperCase() }))} /></label>
          </div>
          <label>CEP<input inputMode="numeric" maxLength="12" value={form.zipCode} onChange={(event) => setForm((current) => ({ ...current, zipCode: event.target.value }))} /></label>
          <label className="toggle-line"><input type="checkbox" checked={form.isDefault} onChange={(event) => setForm((current) => ({ ...current, isDefault: event.target.checked }))} /><span>Usar como endereço principal</span></label>
          <button className="primary" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Salvando...' : 'Salvar endereço'}</button>
        </form>
      </div>
    </>
  );
}

export function ProviderAvailabilityPanel() {
  const [slots, setSlots] = useState(defaultSlots);
  const [blocks, setBlocks] = useState([]);
  const [blockForm, setBlockForm] = useState({ startsAt: '', endsAt: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [savingBlock, setSavingBlock] = useState(false);
  async function load() {
    const [rows, blockRows] = await Promise.all([
      api('/workspace/availability'),
      api('/workspace/availability/blocks')
    ]);
    const byDay = new Map(rows.map((row) => [Number(row.weekday), row]));
    setSlots(defaultSlots.map((slot) => {
      const saved = byDay.get(slot.weekday);
      return saved ? { weekday: slot.weekday, startTime: String(saved.start_time).slice(0, 5), endTime: String(saved.end_time).slice(0, 5), isActive: Boolean(saved.is_active) } : slot;
    }));
    setBlocks(blockRows);
  }
  const refreshState = useRefreshState(load);
  const activeDays = useMemo(() => slots.filter((slot) => slot.isActive).length, [slots]);

  useEffect(() => {
    load().then(() => refreshState.setLastUpdated(new Date())).catch((error) => refreshState.setMessage(error.message));
  }, []);

  function updateSlot(weekday, field, value) {
    setSlots((current) => current.map((slot) => slot.weekday === weekday ? { ...slot, [field]: value } : slot));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    refreshState.setMessage('');
    try {
      const result = await api('/workspace/availability', { method: 'PUT', body: JSON.stringify({ slots }) });
      refreshState.setMessage(result.message);
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveBlock(event) {
    event.preventDefault();
    setSavingBlock(true);
    refreshState.setMessage('');
    try {
      const result = await api('/workspace/availability/blocks', {
        method: 'POST',
        body: JSON.stringify(blockForm)
      });
      setBlockForm({ startsAt: '', endsAt: '', reason: '' });
      refreshState.setMessage(result.message);
      await load();
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    } finally {
      setSavingBlock(false);
    }
  }

  async function removeBlock(id) {
    refreshState.setMessage('');
    try {
      const result = await api(`/workspace/availability/blocks/${id}`, { method: 'DELETE' });
      refreshState.setMessage(result.message);
      await load();
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    }
  }

  const minimumBlockDateTime = dateTimeLocalValue(new Date());
  const minimumBlockEnd = blockForm.startsAt || minimumBlockDateTime;

  return (
    <>
      <DashboardPageHeader icon={CalendarClock} eyebrow="Operação do prestador" title="Disponibilidade semanal" description="Defina os dias e horários em que você pode receber novos atendimentos." {...refreshState} onRefresh={refreshState.refresh} />
      <MessageBanner message={refreshState.message} />
      <section className="section active-section availability-panel">
        <div className="section-heading"><div><h2>Horários de atendimento</h2><p>{activeDays} dia(s) ativo(s) na agenda semanal.</p></div><span className="availability-summary"><CalendarClock size={16} /> Agenda padrão</span></div>
        <form onSubmit={save}>
          <div className="availability-list">
            {slots.map((slot) => (
              <div className={`availability-row ${slot.isActive ? 'is-active' : ''}`} key={slot.weekday}>
                <label className="toggle-line"><input type="checkbox" checked={slot.isActive} onChange={(event) => updateSlot(slot.weekday, 'isActive', event.target.checked)} /><span>{weekDays[slot.weekday]}</span></label>
                <label>Início<input type="time" disabled={!slot.isActive} value={slot.startTime} onChange={(event) => updateSlot(slot.weekday, 'startTime', event.target.value)} /></label>
                <span className="time-divider">até</span>
                <label>Fim<input type="time" disabled={!slot.isActive} value={slot.endTime} onChange={(event) => updateSlot(slot.weekday, 'endTime', event.target.value)} /></label>
                <span className="day-status">{slot.isActive ? 'Disponível' : 'Indisponível'}</span>
              </div>
            ))}
          </div>
          <div className="form-actions"><button className="primary" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Salvando...' : 'Salvar disponibilidade'}</button></div>
        </form>
      </section>
      <section className="section active-section availability-panel">
        <div className="section-heading">
          <div><h2>Bloqueios pontuais</h2><p>Marque folgas e compromissos sem alterar sua disponibilidade semanal.</p></div>
          <span className="availability-summary"><CalendarClock size={16} /> {blocks.length} período(s)</span>
        </div>
        <div className="availability-blocks-grid">
          <form className="availability-block-form" onSubmit={saveBlock}>
            <label>
              Início
              <input
                type="datetime-local"
                required
                min={minimumBlockDateTime}
                value={blockForm.startsAt}
                onChange={(event) => setBlockForm((current) => ({ ...current, startsAt: event.target.value }))}
              />
            </label>
            <label>
              Fim
              <input
                type="datetime-local"
                required
                min={minimumBlockEnd}
                value={blockForm.endsAt}
                onChange={(event) => setBlockForm((current) => ({ ...current, endsAt: event.target.value }))}
              />
            </label>
            <label>
              Motivo (opcional)
              <input
                maxLength="160"
                value={blockForm.reason}
                onChange={(event) => setBlockForm((current) => ({ ...current, reason: event.target.value }))}
              />
            </label>
            <button className="primary" type="submit" disabled={savingBlock}>
              <Save size={17} /> {savingBlock ? 'Salvando...' : 'Bloquear período'}
            </button>
          </form>
          <PaginatedList
            items={blocks}
            className="availability-block-list"
            label="Paginação dos bloqueios de disponibilidade"
            emptyContent={<div className="empty">Nenhum bloqueio pontual cadastrado.</div>}
            renderItem={(block) => (
              <article className="availability-block-row" key={block.id}>
                <div>
                  <strong>{formatAvailabilityBlockDate(block.starts_at)} — {formatAvailabilityBlockDate(block.ends_at)}</strong>
                  <span>{block.reason || 'Indisponibilidade pessoal'}</span>
                </div>
                <button className="icon-only danger" type="button" onClick={() => removeBlock(block.id)} aria-label="Remover bloqueio" title="Remover bloqueio">
                  <Trash2 size={16} />
                </button>
              </article>
            )}
          />
        </div>
      </section>
    </>
  );
}

export function AdminPlatformSettingsPanel() {
  const [settings, setSettings] = useState({ allow_new_registrations: 'true', maintenance_notice: '', support_email: '', service_sla_hours: '24', payment_provider: 'DEMO', email_provider: 'DISABLED', push_provider: 'DISABLED' });
  const [saving, setSaving] = useState(false);
  async function load() {
    const data = await api('/workspace/settings');
    const operationalSettings = { ...data };
    delete operationalSettings.service_fee_rate;
    setSettings((current) => ({ ...current, ...operationalSettings }));
  }
  const refreshState = useRefreshState(load);

  useEffect(() => {
    load().then(() => refreshState.setLastUpdated(new Date())).catch((error) => refreshState.setMessage(error.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    refreshState.setMessage('');
    try {
      const result = await api('/workspace/settings', { method: 'PUT', body: JSON.stringify(settings) });
      refreshState.setMessage(result.message);
      refreshState.setLastUpdated(new Date());
    } catch (error) {
      refreshState.setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <DashboardPageHeader icon={Settings2} eyebrow="Administração" title="Configurações da plataforma" description="Controle parâmetros operacionais que afetam cadastros, suporte e comunicação do sistema." {...refreshState} onRefresh={refreshState.refresh} />
      <MessageBanner message={refreshState.message} />
      <form className="section active-section platform-settings" onSubmit={save}>
        <div className="settings-group">
          <div><span className="form-kicker">Acesso</span><h2>Novos cadastros</h2><p>Controle a entrada de novos clientes e prestadores durante manutenções ou revisões operacionais.</p></div>
          <label className="settings-toggle"><input type="checkbox" checked={settings.allow_new_registrations === 'true'} onChange={(event) => setSettings((current) => ({ ...current, allow_new_registrations: String(event.target.checked) }))} /><span><strong>Permitir novos cadastros</strong><small>Quando desativado, a API bloqueia novas contas.</small></span></label>
        </div>
        <div className="settings-fields">
          <label>Email de suporte<input type="email" required value={settings.support_email} onChange={(event) => setSettings((current) => ({ ...current, support_email: event.target.value }))} /></label>
          <label>SLA de resposta (horas)<input type="number" min="1" max="720" required value={settings.service_sla_hours} onChange={(event) => setSettings((current) => ({ ...current, service_sla_hours: event.target.value }))} /></label>
          <label className="settings-wide">Aviso de manutenção<textarea rows="4" maxLength="240" placeholder="Deixe vazio quando não houver comunicado." value={settings.maintenance_notice} onChange={(event) => setSettings((current) => ({ ...current, maintenance_notice: event.target.value }))} /></label>
        </div>
        <div className="settings-group integrations-settings">
          <div><span className="form-kicker">Integrações</span><h2>Serviços externos</h2><p>Identifique quais canais estão operacionais. Provedores diferentes de demonstração exigem credenciais no servidor.</p></div>
          <div className="integration-grid">
            <label>Pagamentos<select value={settings.payment_provider} onChange={(event) => setSettings((current) => ({ ...current, payment_provider: event.target.value }))}><option value="DEMO">Demonstração</option><option value="MERCADO_PAGO">Mercado Pago (requer credencial)</option><option value="STRIPE">Stripe (requer credencial)</option></select></label>
            <label>Email<select value={settings.email_provider} onChange={(event) => setSettings((current) => ({ ...current, email_provider: event.target.value }))}><option value="DISABLED">Desativado</option><option value="SMTP">SMTP (requer credencial)</option><option value="RESEND">Resend (requer credencial)</option></select></label>
            <label>Push<select value={settings.push_provider} onChange={(event) => setSettings((current) => ({ ...current, push_provider: event.target.value }))}><option value="DISABLED">Desativado</option><option value="EXPO">Expo (requer configuração)</option><option value="FIREBASE">Firebase (requer credencial)</option></select></label>
          </div>
        </div>
        <div className="form-actions"><button className="primary" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Salvando...' : 'Salvar configurações'}</button></div>
      </form>
    </>
  );
}
