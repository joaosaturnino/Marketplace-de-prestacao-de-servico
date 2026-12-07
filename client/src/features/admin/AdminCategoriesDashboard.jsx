import { Tags } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api.js';
import { PaginatedList } from '../../components/PaginatedList.jsx';

export function AdminCategoriesDashboard({ categories, onChanged }) {
  const [form, setForm] = useState({ name: '', description: '', serviceFeeRate: '12' });
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  function startEdit(category) {
    setEditing(category.id);
    setForm({ name: category.name, description: category.description || '', serviceFeeRate: '' });
  }

  function reset() {
    setEditing(null);
    setForm({ name: '', description: '', serviceFeeRate: '12' });
  }

  async function submit(event) {
    event.preventDefault();
    setMessage('');

    try {
      const result = await api(editing ? `/categories/${editing}` : '/categories', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(editing
          ? { name: form.name, description: form.description }
          : form)
      });
      setMessage(result.message);
      reset();
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="split">
      <form className="panel" onSubmit={submit}>
        <div className="panel-title">
          <h3>{editing ? 'Editar categoria' : 'Nova categoria'}</h3>
          <Tags size={18} />
        </div>
        {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}
        <label>
          Nome
          <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
        </label>
        <label>
          Descrição
          <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
        </label>
        {!editing && (
          <label>
            Taxa do serviço (%)
            <input type="number" min="0" max="100" step="0.01" inputMode="decimal" required value={form.serviceFeeRate} onChange={(event) => setForm((current) => ({ ...current, serviceFeeRate: event.target.value }))} />
            <small>Descontada do valor dos serviços desta categoria. Depois, administre as taxas em Taxas de serviços.</small>
          </label>
        )}
        <div className="modal-actions">
          {editing && <button type="button" onClick={reset}>Cancelar edição</button>}
          <button className="primary" type="submit">{editing ? 'Salvar categoria' : 'Criar categoria'}</button>
        </div>
      </form>

      <section className="panel">
        <div className="panel-title">
          <h3>Categorias cadastradas</h3>
          <span className="rating-pill">{categories.length}</span>
        </div>
        <PaginatedList
          items={categories}
          className="stack"
          label="Paginação de categorias"
          renderItem={(category) => (
            <div className="list-item service-management-row" key={category.id}>
              <div>
                <strong>{category.name}</strong>
                <span>{category.description || 'Sem descrição'}</span>
              </div>
              <button type="button" onClick={() => startEdit(category)}>Editar</button>
            </div>
          )}
        />
      </section>
    </section>
  );
}

