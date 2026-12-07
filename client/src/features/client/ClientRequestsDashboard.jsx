import { MessageSquareText, Star, Trash2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { RequestJourney } from '../../components/RequestJourney.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ClientRequestsDashboard({ requests, onSubmitReview, onCancelRequest, onDeleteRequest, onOpenConversation }) {
  const [reviewForm, setReviewForm] = useState({ requestId: null, rating: 5, comment: '' });
  const [filter, setFilter] = useState('TODOS');
  const visibleRequests = filter === 'TODOS' ? requests : requests.filter((request) => request.status === filter);

  function startReview(request) {
    setReviewForm({ requestId: request.id, rating: 5, comment: '' });
  }

  async function submit(event) {
    event.preventDefault();
    await onSubmitReview(reviewForm.requestId, Number(reviewForm.rating), reviewForm.comment);
    setReviewForm({ requestId: null, rating: 5, comment: '' });
  }

  return (
    <section className="section active-section">
      <div className="section-heading">
        <div>
          <h2>Minhas solicitações</h2>
          <p>Acompanhe atendimento, pagamento e avalie serviços concluídos.</p>
        </div>
        <div className="segmented inline-segmented">
          {['TODOS', 'SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'].map((status) => (
            <button className={filter === status ? 'active' : ''} type="button" key={status} onClick={() => setFilter(status)}>
              {status === 'TODOS' ? 'Todas' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <PaginatedList
        items={visibleRequests}
        className="finance-table"
        label="Paginação das solicitações"
        emptyContent={<div className="empty">Nenhuma solicitação encontrada.</div>}
        renderItem={(request) => (
            <article className="finance-row request-history-row" key={request.id}>
              <div className="finance-row-main">
                <strong>{request.service_title}</strong>
                <span>{request.provider_name} - {formatCell('scheduled_at', request.scheduled_at)}</span>
              </div>
              <div className="finance-values">
                {Number(request.discount_amount || 0) > 0 && (
                  <div>
                    <span>Cupom {request.coupon_code}</span>
                    <strong>- {currency.format(request.discount_amount)}</strong>
                  </div>
                )}
                <div>
                  <span>Status</span>
                  <strong>{request.status}</strong>
                </div>
                <div>
                  <span>Pagamento</span>
                  <strong>{request.payment_status || 'PENDENTE'}</strong>
                </div>
                <div>
                  <span>Valor</span>
                  <strong>{currency.format(request.total_amount || 0)}</strong>
                </div>
              </div>
              <RequestJourney request={request} role="CLIENTE" />
              <div className="finance-actions">
                <button type="button" onClick={() => onOpenConversation(request)}>
                  <MessageSquareText size={16} /> Conversar
                </button>
                {!['CONCLUIDO', 'CANCELADO'].includes(request.status) && (
                  <button type="button" onClick={() => onCancelRequest(request.id)}>
                    <XCircle size={16} /> Cancelar
                  </button>
                )}
                {request.status === 'CANCELADO' && (
                  <button type="button" onClick={() => onDeleteRequest(request.id)}>
                    <Trash2 size={16} /> Excluir
                  </button>
                )}
                {request.review_rating ? (
                  <span className="rating-pill"><Star size={15} /> {request.review_rating}/5</span>
                ) : request.status === 'CONCLUIDO' && request.payment_status === 'PAGO' ? (
                  <button type="button" onClick={() => startReview(request)}>Avaliar</button>
                ) : (
                  <small>Avaliação após conclusão</small>
                )}
              </div>
              {reviewForm.requestId === request.id && (
                <form className="review-form" onSubmit={submit}>
                  <label>
                    Nota
                    <select value={reviewForm.rating} onChange={(event) => setReviewForm((current) => ({ ...current, rating: event.target.value }))}>
                      <option value="5">5 - Excelente</option>
                      <option value="4">4 - Muito bom</option>
                      <option value="3">3 - Bom</option>
                      <option value="2">2 - Regular</option>
                      <option value="1">1 - Ruim</option>
                    </select>
                  </label>
                  <label>
                    Comentário
                    <textarea value={reviewForm.comment} onChange={(event) => setReviewForm((current) => ({ ...current, comment: event.target.value }))} />
                  </label>
                  <div className="modal-actions">
                    <button type="button" onClick={() => setReviewForm({ requestId: null, rating: 5, comment: '' })}>Cancelar</button>
                    <button className="primary" type="submit">Enviar avaliação</button>
                  </div>
                </form>
              )}
            </article>
        )}
      />
    </section>
  );
}

export function ConversationModal({ conversation, setConversation, onSubmit, currentRole }) {
  const request = conversation.request;

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal conversation-modal" onSubmit={onSubmit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow"><MessageSquareText size={16} /> Conversa da solicitação</span>
            <h3>{request.service_title}</h3>
            <p>{request.client_name ? `Cliente: ${request.client_name}` : `Prestador: ${request.provider_name}`}</p>
          </div>
          <StatusBadge value={request.status} />
        </div>

        <PaginatedList
          items={conversation.messages}
          className="conversation-log"
          label="Paginação das mensagens da solicitação"
          initialPage="last"
          emptyContent={<div className="empty compact">{conversation.loading ? 'Carregando conversa...' : 'Nenhuma mensagem ainda.'}</div>}
          renderItem={(message) => {
            const isOwn = message.sender_role === currentRole;
            return (
              <div className={`message-bubble ${isOwn ? 'own' : ''}`} key={message.id}>
                <div>
                  <strong>{message.sender_name}</strong>
                  <small>{formatCell('created_at', message.created_at)}</small>
                </div>
                <p>{message.message}</p>
              </div>
            );
          }}
        />

        <label>
          Mensagem
          <textarea
            value={conversation.text}
            onChange={(event) => setConversation((current) => ({ ...current, text: event.target.value }))}
            placeholder="Combine detalhes do atendimento, acesso ao local ou observações finais"
          />
        </label>
        <div className="modal-actions">
          <button type="button" onClick={() => setConversation({ request: null, messages: [], text: '', loading: false })}>Fechar</button>
          <button className="primary" type="submit" disabled={conversation.loading || !conversation.text.trim()}>
            {conversation.loading ? 'Enviando...' : 'Enviar mensagem'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function DeleteRequestModal({ request, onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop modal-backdrop-alert" role="presentation">
      <section className="modal modal-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-request-title">
        <div className="confirm-icon"><Trash2 size={22} /></div>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Histórico da solicitação</span>
            <h3 id="delete-request-title">Excluir solicitação?</h3>
            <p>{request.service_title}</p>
          </div>
        </div>
        <div className="confirm-copy">
          <p>Esta solicitação e os dados relacionados serão removidos do histórico. Essa ação não pode ser desfeita.</p>
        </div>
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>Voltar</button>
          <button className="danger" type="button" onClick={onConfirm}><Trash2 size={16} /> Excluir</button>
        </div>
      </section>
    </div>
  );
}
