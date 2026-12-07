import { AlertTriangle, CalendarClock, Check, Clock3, Scale, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { RequestJourney } from '../../components/RequestJourney.jsx';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function displayDate(value) {
  if (!value) return 'Horário ainda não definido';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTime.format(date);
}

function toLocalInput(value) {
  const saved = value ? new Date(value) : null;
  const date = saved && saved.getTime() > Date.now() + 30 * 60 * 1000
    ? saved
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function OperationsCenter({ user }) {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState(user.role === 'ADMIN' ? 'CONTESTACOES' : 'PROXIMOS');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeAction, setActiveAction] = useState(null);
  const [reschedule, setReschedule] = useState({ scheduledAt: '', reason: '' });
  const [dispute, setDispute] = useState({ category: 'QUALIDADE', description: '' });
  const [resolution, setResolution] = useState('');

  async function load() {
    setLoading(true);
    try {
      setRows(await api('/operations/center'));
      setLastUpdated(new Date());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const visibleRows = useMemo(() => rows.filter((row) => {
    if (filter === 'TODOS') return true;
    if (filter === 'CONTESTACOES') return Boolean(row.dispute_id);
    if (filter === 'REAGENDAMENTOS') return row.reschedule_status === 'PENDENTE';
    return ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(row.status);
  }), [filter, rows]);

  function beginReschedule(row) {
    setActiveAction({ type: 'reschedule', id: row.id });
    setReschedule({ scheduledAt: toLocalInput(row.scheduled_at), reason: '' });
  }

  async function submit(path, options) {
    setMessage('');
    try {
      const result = await api(path, options);
      setMessage(result.message);
      setActiveAction(null);
      setResolution('');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const openDisputes = rows.filter((row) => ['ABERTA', 'EM_ANALISE'].includes(row.dispute_status)).length;
  const pendingReschedules = rows.filter((row) => row.reschedule_status === 'PENDENTE').length;

  return (
    <>
      <DashboardPageHeader
        icon={CalendarClock}
        eyebrow={user.role === 'ADMIN' ? 'Controle operacional' : 'Meus atendimentos'}
        title="Central de atendimentos"
        description="Reagende compromissos, acompanhe aprovações e resolva contestações com histórico preservado."
        lastUpdated={lastUpdated}
        refreshing={loading}
        onRefresh={load}
      />
      <MessageBanner message={message} />

      <section className="operations-summary" aria-label="Resumo da central">
        <div><CalendarClock size={19} /><span>Atendimentos</span><strong>{rows.length}</strong></div>
        <div><Clock3 size={19} /><span>Reagendamentos</span><strong>{pendingReschedules}</strong></div>
        <div><Scale size={19} /><span>Contestações abertas</span><strong>{openDisputes}</strong></div>
      </section>

      <section className="section active-section operations-center">
        <div className="section-heading operations-toolbar">
          <div><h2>Histórico operacional</h2><p>Dados sincronizados entre cliente, prestador e administração.</p></div>
          <div className="segmented-control" role="tablist" aria-label="Filtrar atendimentos">
            {(user.role === 'ADMIN' ? [['CONTESTACOES', 'Contestações'], ['REAGENDAMENTOS', 'Reagendamentos'], ['TODOS', 'Todos']] : [['PROXIMOS', 'Em andamento'], ['REAGENDAMENTOS', 'Reagendamentos'], ['CONTESTACOES', 'Contestações'], ['TODOS', 'Todos']]).map(([value, label]) => (
              <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
        </div>

        <PaginatedList
          items={visibleRows}
          className="operations-list"
          label="Paginação do histórico operacional"
          emptyContent={!loading && <div className="empty">Nenhum atendimento corresponde a este filtro.</div>}
          renderItem={(row) => {
            const canRespond = row.reschedule_status === 'PENDENTE' && Number(row.proposed_by) !== Number(user.id);
            const canReschedule = user.role !== 'ADMIN' && ['SOLICITADO', 'ACEITO'].includes(row.status);
            const canDispute = user.role !== 'ADMIN' && !['ABERTA', 'EM_ANALISE'].includes(row.dispute_status);
            return (
              <article className="operation-row" key={row.id}>
                <div className="operation-main">
                  <span className="operation-date"><CalendarClock size={18} /> {displayDate(row.scheduled_at)}</span>
                  <h3>{row.service_title}</h3>
                  <p>{user.role === 'CLIENTE' ? row.provider_name : user.role === 'PRESTADOR' ? row.client_name : `${row.client_name} e ${row.provider_name}`}</p>
                  <div className="operation-meta"><StatusBadge value={row.status} /><span>{money.format(Number(row.total_amount || 0))}</span><span>{row.duration_minutes || 60} min</span></div>
                </div>
                <RequestJourney request={row} role={user.role} />

                <div className="operation-events">
                  {row.reschedule_id && (
                    <div className={`operation-event event-${String(row.reschedule_status).toLowerCase()}`}>
                      <Clock3 size={17} /><div><strong>Reagendamento {String(row.reschedule_status).toLowerCase()}</strong><span>{displayDate(row.proposed_at)}</span>{row.reschedule_reason && <small>{row.reschedule_reason}</small>}</div>
                      {canRespond && <div className="compact-actions"><button className="icon-only success" type="button" title="Aceitar horário" onClick={() => submit(`/operations/reschedules/${row.reschedule_id}`, { method: 'PATCH', body: JSON.stringify({ status: 'ACEITO' }) })}><Check size={16} /></button><button className="icon-only danger" type="button" title="Recusar horário" onClick={() => submit(`/operations/reschedules/${row.reschedule_id}`, { method: 'PATCH', body: JSON.stringify({ status: 'RECUSADO' }) })}><X size={16} /></button></div>}
                    </div>
                  )}
                  {row.dispute_id && (
                    <div className={`operation-event dispute event-${String(row.dispute_status).toLowerCase()}`}>
                      <Scale size={17} /><div><strong>{row.dispute_category} · {String(row.dispute_status).replace('_', ' ')}</strong><span>{row.dispute_description}</span>{row.dispute_resolution && <small>Resolução: {row.dispute_resolution}</small>}</div>
                    </div>
                  )}
                </div>

                <div className="operation-actions">
                  {canReschedule && <button type="button" onClick={() => beginReschedule(row)}><CalendarClock size={16} /> Reagendar</button>}
                  {canDispute && <button type="button" onClick={() => setActiveAction({ type: 'dispute', id: row.id })}><AlertTriangle size={16} /> Contestar</button>}
                  {user.role === 'ADMIN' && row.dispute_id && ['ABERTA', 'EM_ANALISE'].includes(row.dispute_status) && <button className="primary" type="button" onClick={() => setActiveAction({ type: 'resolve', id: row.dispute_id })}><Scale size={16} /> Analisar</button>}
                </div>

                {activeAction?.id === row.id && activeAction.type === 'reschedule' && (
                  <form className="inline-operation-form" onSubmit={(event) => { event.preventDefault(); submit(`/operations/requests/${row.id}/reschedules`, { method: 'POST', body: JSON.stringify(reschedule) }); }}>
                    <label>Novo horário<input type="datetime-local" required value={reschedule.scheduledAt} onChange={(event) => setReschedule((current) => ({ ...current, scheduledAt: event.target.value }))} /></label>
                    <label>Motivo<input maxLength="500" placeholder="Explique brevemente" value={reschedule.reason} onChange={(event) => setReschedule((current) => ({ ...current, reason: event.target.value }))} /></label>
                    <button className="primary" type="submit">Enviar proposta</button><button type="button" onClick={() => setActiveAction(null)}>Cancelar</button>
                  </form>
                )}
                {activeAction?.id === row.id && activeAction.type === 'dispute' && (
                  <form className="inline-operation-form" onSubmit={(event) => { event.preventDefault(); submit(`/operations/requests/${row.id}/disputes`, { method: 'POST', body: JSON.stringify(dispute) }); }}>
                    <label>Categoria<select value={dispute.category} onChange={(event) => setDispute((current) => ({ ...current, category: event.target.value }))}><option value="QUALIDADE">Qualidade</option><option value="PAGAMENTO">Pagamento</option><option value="ATRASO">Atraso</option><option value="CANCELAMENTO">Cancelamento</option><option value="CONDUTA">Conduta</option><option value="OUTRO">Outro</option></select></label>
                    <label className="operation-wide">Descrição<textarea required minLength="20" maxLength="1500" rows="3" value={dispute.description} onChange={(event) => setDispute((current) => ({ ...current, description: event.target.value }))} /></label>
                    <button className="primary" type="submit">Abrir contestação</button><button type="button" onClick={() => setActiveAction(null)}>Cancelar</button>
                  </form>
                )}
                {user.role === 'ADMIN' && activeAction?.id === row.dispute_id && activeAction.type === 'resolve' && (
                  <form className="inline-operation-form" onSubmit={(event) => { event.preventDefault(); submit(`/operations/disputes/${row.dispute_id}`, { method: 'PATCH', body: JSON.stringify({ status: 'RESOLVIDA', resolution }) }); }}>
                    <label className="operation-wide">Decisão administrativa<textarea required minLength="10" maxLength="1500" rows="3" value={resolution} onChange={(event) => setResolution(event.target.value)} /></label>
                    <button type="button" onClick={() => submit(`/operations/disputes/${row.dispute_id}`, { method: 'PATCH', body: JSON.stringify({ status: 'EM_ANALISE', resolution: '' }) })}>Marcar em análise</button>
                    <button className="primary" type="submit">Concluir análise</button><button type="button" onClick={() => setActiveAction(null)}>Cancelar</button>
                  </form>
                )}
              </article>
            );
          }}
        />
      </section>
    </>
  );
}
