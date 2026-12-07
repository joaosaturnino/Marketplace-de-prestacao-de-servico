import { MessageSquareText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { MessageBanner, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

export function SupportDashboard({ admin = false }) {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [form, setForm] = useState({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
  const [reply, setReply] = useState('');
  const [message, setMessage] = useState('');
  const openTickets = tickets.filter((ticket) => ticket.status !== 'FECHADO');
  const highPriority = tickets.filter((ticket) => ticket.priority === 'ALTA' && ticket.status !== 'FECHADO');

  async function loadTickets() {
    const rows = await api('/support/tickets');
    setTickets(rows);
    if (selectedTicket) {
      const fresh = rows.find((ticket) => ticket.id === selectedTicket.id);
      setSelectedTicket(fresh || null);
    }
  }

  async function loadMessages(ticket) {
    setSelectedTicket(ticket);
    setMessages(await api(`/support/tickets/${ticket.id}/messages`));
  }

  useEffect(() => {
    loadTickets().catch((error) => setMessage(error.message));
  }, []);

  async function createTicket(event) {
    event.preventDefault();
    setMessage('');
    try {
      const result = await api('/support/tickets', { method: 'POST', body: JSON.stringify(form) });
      setMessage(result.message);
      setForm({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
      await loadTickets();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function sendReply(event) {
    event.preventDefault();
    if (!selectedTicket || !reply.trim()) return;
    setMessage('');
    try {
      const result = await api(`/support/tickets/${selectedTicket.id}/messages`, { method: 'POST', body: JSON.stringify({ message: reply }) });
      setReply('');
      setMessage(result.message);
      await loadTickets();
      await loadMessages(selectedTicket);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateStatus(status) {
    if (!selectedTicket) return;
    setMessage('');
    try {
      const result = await api(`/support/tickets/${selectedTicket.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setMessage(result.message);
      await loadTickets();
      await loadMessages({ ...selectedTicket, status });
    } catch (error) {
      setMessage(error.message);
    }
  }

  return <section className="support-page">
    <MessageBanner message={message} />
    <div className="insight-grid">
      <article className="insight-card insight-neutral"><span>Chamados</span><strong>{tickets.length}</strong><small>Total registrado</small></article>
      <article className="insight-card insight-warning"><span>Em aberto</span><strong>{openTickets.length}</strong><small>Aguardando resolução</small></article>
      <article className="insight-card insight-success"><span>Alta prioridade</span><strong>{highPriority.length}</strong><small>Demandas sensíveis</small></article>
    </div>

    <section className="support-layout">
      <form className="panel" onSubmit={createTicket}>
        <div className="panel-title"><h3>Novo chamado</h3><MessageSquareText size={18} /></div>
        <label>Assunto<input required minLength="4" maxLength="160" value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} /></label>
        <div className="form-grid">
          <label>Categoria<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}><option value="PAGAMENTO">Pagamento</option><option value="ATENDIMENTO">Atendimento</option><option value="PLANO">Plano</option><option value="CONTA">Conta</option><option value="TECNICO">Técnico</option><option value="OUTRO">Outro</option></select></label>
          <label>Prioridade<select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}><option value="BAIXA">Baixa</option><option value="MEDIA">Média</option><option value="ALTA">Alta</option></select></label>
        </div>
        <label>Mensagem<textarea required minLength="4" maxLength="4000" value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} /></label>
        <button className="primary" type="submit">Abrir chamado</button>
      </form>

      <section className="section active-section">
        <div className="section-heading compact-heading"><div><h2>{admin ? 'Todos os chamados' : 'Meus chamados'}</h2><p>Selecione um chamado para acompanhar a conversa.</p></div></div>
        <PaginatedList
          items={tickets}
          className="ticket-list"
          label="Paginação dos chamados"
          emptyContent={<div className="empty compact">Nenhum chamado encontrado.</div>}
          renderItem={(ticket) => <button className={selectedTicket?.id === ticket.id ? 'ticket-card active' : 'ticket-card'} type="button" key={ticket.id} onClick={() => loadMessages(ticket)}><span>{ticket.category} - {ticket.priority}</span><strong>{ticket.subject}</strong><small>{admin ? `${ticket.user_name} - ${ticket.user_role}` : `${ticket.messages_count} mensagem(ns)`}</small><StatusBadge value={ticket.status} /></button>}
        />
      </section>

      <section className="section active-section support-thread">
        <div className="section-heading compact-heading"><div><h2>{selectedTicket ? selectedTicket.subject : 'Conversa'}</h2><p>{selectedTicket ? 'Histórico do chamado selecionado.' : 'Selecione um chamado para ver mensagens.'}</p></div>{selectedTicket ? <StatusBadge value={selectedTicket.status} /> : null}</div>
        <PaginatedList
          items={messages}
          className="support-messages"
          label="Paginação das mensagens do chamado"
          initialPage="last"
          emptyContent={<div className="empty compact">{selectedTicket ? 'Nenhuma mensagem neste chamado.' : 'A conversa aparece aqui.'}</div>}
          renderItem={(item) => (
            <article key={item.id}>
              <div><strong>{item.sender_name}</strong><small>{item.sender_role} - {formatCell('created_at', item.created_at)}</small></div>
              <p>{item.message}</p>
            </article>
          )}
        />
        {selectedTicket && selectedTicket.status !== 'FECHADO' ? <form className="support-reply" onSubmit={sendReply}>
          <textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Escreva uma resposta" />
          <div className="action-strip"><button className="primary" type="submit">Enviar resposta</button>{admin && selectedTicket.status !== 'EM_ANALISE' ? <button type="button" onClick={() => updateStatus('EM_ANALISE')}>Em análise</button> : null}<button type="button" onClick={() => updateStatus('FECHADO')}>Fechar chamado</button></div>
        </form> : null}
      </section>
    </section>
  </section>;
}
