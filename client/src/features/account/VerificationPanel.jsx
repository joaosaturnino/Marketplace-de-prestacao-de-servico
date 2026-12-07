import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { MessageBanner, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

export function VerificationPanel({ user }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '' });
  const [reviewNote, setReviewNote] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const data = await api(user.role === 'ADMIN' ? '/verification/admin' : '/verification/mine');
      setRows(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [user.role]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    try {
      const result = await api('/verification/mine', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      setForm({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '' });
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function review(item, status) {
    try {
      const result = await api(`/verification/admin/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote })
      });
      setMessage(result.message);
      setReviewNote('');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  if (user.role !== 'PRESTADOR' && user.role !== 'ADMIN') {
    return (
      <section className="section active-section">
        <div className="empty">A verificação documental é usada para prestadores e administradores.</div>
      </section>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><ShieldCheck size={16} /> Verificação</span>
          <h2>{user.role === 'ADMIN' ? 'Verificações de prestadores' : 'Minha verificação'}</h2>
          <p>{user.role === 'ADMIN' ? 'Analise documentos enviados e aprove prestadores.' : 'Envie seus dados para receber o selo de prestador verificado.'}</p>
        </div>
      </header>
      <MessageBanner message={message} />

      {user.role === 'PRESTADOR' && (
        <form className="panel verification-form" onSubmit={submit}>
          <div className="panel-title">
            <h3>Enviar documentação</h3>
            <ShieldCheck size={18} />
          </div>
          <div className="form-grid">
            <label>
              Tipo
              <select value={form.documentType} onChange={(event) => update('documentType', event.target.value)}>
                <option value="CPF">CPF</option>
                <option value="CNPJ">CNPJ</option>
                <option value="MEI">MEI</option>
                <option value="OUTRO">Outro</option>
              </select>
            </label>
            <label>
              Número
              <input value={form.documentNumber} onChange={(event) => update('documentNumber', event.target.value)} />
            </label>
          </div>
          <label>
            Link do documento ou comprovante
            <input value={form.documentUrl} onChange={(event) => update('documentUrl', event.target.value)} placeholder="https://..." />
          </label>
          <label>
            Observações
            <textarea value={form.notes} onChange={(event) => update('notes', event.target.value)} />
          </label>
          <button className="primary" type="submit"><ShieldCheck size={18} /> Enviar para análise</button>
        </form>
      )}

      {user.role === 'ADMIN' && (
        <section className="panel verification-review">
          <label>
            Observação para aprovação ou recusa
            <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
          </label>
        </section>
      )}

      <section className="section active-section">
        <PaginatedList
          items={rows}
          className="verification-list"
          label="Paginação de verificações"
          emptyContent={<div className="empty">Nenhuma verificação encontrada.</div>}
          renderItem={(item) => (
            <article className="verification-card" key={item.id}>
              <div>
                <strong>{user.role === 'ADMIN' ? item.provider_name : `${item.document_type} ${item.document_number}`}</strong>
                <p>{item.notes || item.review_note || 'Sem observações.'}</p>
                <small>{item.provider_email || item.document_url || 'Sem link informado'} - {new Date(item.created_at).toLocaleString('pt-BR')}</small>
              </div>
              <div>
                <StatusBadge value={item.status} />
                {user.role === 'ADMIN' && item.status === 'PENDENTE' && (
                  <>
                    <button type="button" onClick={() => review(item, 'APROVADO')}>Aprovar</button>
                    <button type="button" className="danger" onClick={() => review(item, 'RECUSADO')}>Recusar</button>
                  </>
                )}
              </div>
            </article>
          )}
        />
      </section>
    </>
  );
}
