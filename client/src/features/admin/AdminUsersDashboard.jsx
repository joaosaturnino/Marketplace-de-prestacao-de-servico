import { Clock3, ShieldCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { roles } from '../../config/navigation.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function AdminUsersDashboard({ users, onStatusChange, onVerificationChange }) {
  const [filter, setFilter] = useState('TODOS');
  const [message, setMessage] = useState('');
  const filteredUsers = users.filter((user) => filter === 'TODOS' || user.role === filter);
  const totals = {
    active: users.filter((user) => user.status === 'ATIVO').length,
    blocked: users.filter((user) => user.status === 'BLOQUEADO').length,
    verified: users.filter((user) => user.role === 'PRESTADOR' && Boolean(user.is_verified)).length,
    providers: users.filter((user) => user.role === 'PRESTADOR').length
  };

  async function changeStatus(user) {
    setMessage('');

    try {
      await onStatusChange(user.id, user.status === 'ATIVO' ? 'BLOQUEADO' : 'ATIVO');
      setMessage('Status do usuário atualizado.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function changeVerification(user) {
    setMessage('');

    try {
      await onVerificationChange(user.id, !Boolean(user.is_verified));
      setMessage('Verificação do prestador atualizada.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      {message && <div className={message.includes('atualizada') ? 'notice' : 'error'}>{message}</div>}

      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><UsersRound size={21} /></span>
          <span>Usuários ativos</span>
          <strong>{totals.active}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ShieldCheck size={21} /></span>
          <span>Prestadores verificados</span>
          <strong>{totals.verified} de {totals.providers}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><Clock3 size={21} /></span>
          <span>Contas bloqueadas</span>
          <strong>{totals.blocked}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Diretório de usuários</h2>
            <p>Analise perfil, status, plano, volume e a situação comercial de cada conta.</p>
          </div>
          <div className="segmented inline-segmented">
            {['TODOS', 'CLIENTE', 'PRESTADOR', 'ADMIN'].map((role) => (
              <button
                className={filter === role ? 'active' : ''}
                type="button"
                key={role}
                onClick={() => setFilter(role)}
              >
                {role === 'TODOS' ? 'Todos' : roles[role]}
              </button>
            ))}
          </div>
        </div>

        <PaginatedList
          items={filteredUsers}
          className="user-management-grid"
          label="Paginação de usuários"
          emptyContent={<div className="empty">Nenhum usuário encontrado.</div>}
          renderItem={(user) => (
              <article
                className={`user-management-card${user.role === 'PRESTADOR' ? ' provider-management-card' : ''}`}
                key={user.id}
              >
                <div className="user-card-head">
                  <div>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <StatusBadge value={user.status} />
                </div>

                <div className="user-card-meta">
                  <span>{roles[user.role]}</span>
                  <span>{user.city || '-'}{user.state ? `, ${user.state}` : ''}</span>
                  <span>{user.phone || 'Sem telefone'}</span>
                </div>

                <div className="user-card-stats">
                  <div>
                    <span>Solicitações</span>
                    <strong>{user.requests_count || 0}</strong>
                  </div>
                  <div>
                    <span>Volume</span>
                    <strong>{currency.format(user.gross_volume || 0)}</strong>
                  </div>
                  <div>
                    <span>Serviços</span>
                    <strong>{user.services_count || 0}</strong>
                  </div>
                </div>

                {user.role === 'PRESTADOR' && (
                  <>
                    <div className="provider-control-strip">
                      <span>Tipos de serviço: <strong>{user.service_types || 'Ainda não cadastrados'}</strong></span>
                      <span>Plano: <strong>{user.plan_name || 'Sem plano'}</strong></span>
                      <span>Verificação: <strong>{user.is_verified ? 'Aprovado' : 'Pendente'}</strong></span>
                    </div>
                  </>
                )}

                <div className="card-actions">
                  <button type="button" onClick={() => changeStatus(user)}>
                    {user.status === 'ATIVO' ? 'Bloquear' : 'Desbloquear'}
                  </button>
                  {user.role === 'PRESTADOR' && (
                    <button type="button" onClick={() => changeVerification(user)}>
                      {user.is_verified ? 'Remover verificação' : 'Verificar prestador'}
                    </button>
                  )}
                </div>
              </article>
          )}
        />
      </section>
    </>
  );
}

