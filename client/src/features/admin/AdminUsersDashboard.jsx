import { Clock3, Save, ShieldCheck, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { roles } from '../../config/navigation.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function AdminUsersDashboard({ users, onStatusChange, onVerificationChange, onServiceFeeChange }) {
  const [filter, setFilter] = useState('TODOS');
  const [message, setMessage] = useState('');
  const [feeDrafts, setFeeDrafts] = useState({});
  const [serviceFeeDrafts, setServiceFeeDrafts] = useState({});
  const [savingFeeFor, setSavingFeeFor] = useState(null);
  const [savingServiceFeeFor, setSavingServiceFeeFor] = useState(null);
  const filteredUsers = users.filter((user) => filter === 'TODOS' || user.role === filter);
  const totals = {
    active: users.filter((user) => user.status === 'ATIVO').length,
    blocked: users.filter((user) => user.status === 'BLOQUEADO').length,
    verified: users.filter((user) => user.role === 'PRESTADOR' && Boolean(user.is_verified)).length,
    providers: users.filter((user) => user.role === 'PRESTADOR').length
  };

  useEffect(() => {
    setFeeDrafts(Object.fromEntries(
      users
        .filter((user) => user.role === 'PRESTADOR')
        .map((user) => [user.id, user.service_fee_rate === null || user.service_fee_rate === undefined ? '' : String(user.service_fee_rate)])
    ));
    setServiceFeeDrafts(Object.fromEntries(
      users.flatMap((user) => (user.services || []).map((service) => [service.id, service.service_fee_rate === null || service.service_fee_rate === undefined ? '' : String(service.service_fee_rate)]))
    ));
  }, [users]);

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

  async function saveServiceFee(user, usePlanRate = false) {
    setMessage('');
    setSavingFeeFor(user.id);

    try {
      const draft = feeDrafts[user.id] ?? '';
      const rate = usePlanRate ? null : Number(draft);
      if (!usePlanRate && (draft === '' || !Number.isFinite(rate) || rate < 0 || rate > 100)) {
        throw new Error('Informe uma taxa entre 0% e 100%.');
      }
      const result = await onServiceFeeChange(user.id, rate);
      setMessage(result?.message || 'Taxa de serviço atualizada.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSavingFeeFor(null);
    }
  }

  async function saveSpecificServiceFee(service, useProviderRate = false) {
    setMessage('');
    setSavingServiceFeeFor(service.id);
    try {
      const draft = serviceFeeDrafts[service.id] ?? '';
      const rate = useProviderRate ? null : Number(draft);
      if (!useProviderRate && (draft === '' || !Number.isFinite(rate) || rate < 0 || rate > 100)) {
        throw new Error('Informe uma taxa específica entre 0% e 100%.');
      }
      const result = await api(`/admin/services/${service.id}/service-fee`, {
        method: 'PATCH',
        body: JSON.stringify({ serviceFeeRate: rate })
      });
      setServiceFeeDrafts((current) => ({ ...current, [service.id]: rate === null ? '' : String(rate) }));
      setMessage(result.message || 'Taxa específica atualizada.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSavingServiceFeeFor(null);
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

        <div className="user-management-grid">
          {filteredUsers.length === 0 ? (
            <div className="empty">Nenhum usuário encontrado.</div>
          ) : (
            filteredUsers.map((user) => (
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
                      <span>Taxa do plano: <strong>{user.commission_rate !== null && user.commission_rate !== undefined ? `${Number(user.commission_rate).toFixed(2)}%` : 'Padrão 12,00%'}</strong></span>
                      <span>Taxa aplicada: <strong>{Number(user.effective_service_fee_rate || 0).toFixed(2)}%</strong></span>
                      <span>Verificação: <strong>{user.is_verified ? 'Aprovado' : 'Pendente'}</strong></span>
                    </div>
                    <div className="provider-fee-editor">
                      <label htmlFor={`provider-fee-${user.id}`}>
                        Taxa personalizada por serviço
                        <span>Este percentual substitui a taxa do plano nas próximas contratações.</span>
                      </label>
                      <div className="provider-fee-input">
                        <input
                          id={`provider-fee-${user.id}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          inputMode="decimal"
                          placeholder="Ex.: 15,00"
                          value={feeDrafts[user.id] ?? ''}
                          onChange={(event) => setFeeDrafts((current) => ({ ...current, [user.id]: event.target.value }))}
                        />
                        <span>%</span>
                      </div>
                      <button
                        className="primary"
                        type="button"
                        disabled={savingFeeFor === user.id}
                        onClick={() => saveServiceFee(user)}
                      >
                        <Save size={16} /> {savingFeeFor === user.id ? 'Salvando' : 'Salvar taxa'}
                      </button>
                      <button
                        type="button"
                        disabled={savingFeeFor === user.id || user.service_fee_rate === null || user.service_fee_rate === undefined}
                        onClick={() => saveServiceFee(user, true)}
                      >
                        Usar taxa do plano
                      </button>
                    </div>
                    <div className="service-fee-rules">
                      <div>
                        <strong>Taxas por tipo de serviço</strong>
                        <span>Uma taxa específica tem prioridade sobre a taxa geral do prestador e a taxa do plano.</span>
                      </div>
                      {(user.services || []).length ? (user.services || []).map((service) => (
                        <article key={service.id}>
                          <div><strong>{service.title}</strong><span>{service.category_name} · {service.status}</span></div>
                          <label htmlFor={`service-fee-${service.id}`}>Taxa (%)</label>
                          <input id={`service-fee-${service.id}`} type="number" min="0" max="100" step="0.01" inputMode="decimal" placeholder="Padrão" value={serviceFeeDrafts[service.id] ?? ''} onChange={(event) => setServiceFeeDrafts((current) => ({ ...current, [service.id]: event.target.value }))} />
                          <button className="primary" type="button" disabled={savingServiceFeeFor === service.id} onClick={() => saveSpecificServiceFee(service)}>{savingServiceFeeFor === service.id ? 'Salvando' : 'Salvar'}</button>
                          <button type="button" disabled={savingServiceFeeFor === service.id || (serviceFeeDrafts[service.id] ?? '') === ''} onClick={() => saveSpecificServiceFee(service, true)}>Usar padrão</button>
                        </article>
                      )) : <span className="hint">Este prestador ainda não possui serviços cadastrados.</span>}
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
            ))
          )}
        </div>
      </section>
    </>
  );
}

