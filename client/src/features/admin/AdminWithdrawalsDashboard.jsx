import { useState } from 'react';
import { CheckCircle2, Clock3, Search, XCircle } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPayoutMethod(value) {
  return { PIX: 'PIX', CONTA_BANCARIA: 'Conta bancária' }[value] || value || '-';
}

export function AdminWithdrawalsDashboard({ withdrawals, onStatusChange }) {
  const [pendingAction, setPendingAction] = useState(null);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');
  const pendingCount = withdrawals.filter((item) => item.status === 'SOLICITADO').length;
  const inProgressCount = withdrawals.filter((item) => item.status === 'PROCESSANDO').length;
  const paidCount = withdrawals.filter((item) => item.status === 'PAGO').length;
  const totals = {
    processing: withdrawals
      .filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status))
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    paid: withdrawals
      .filter((item) => item.status === 'PAGO')
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    refused: withdrawals.filter((item) => item.status === 'RECUSADO').length
  };
  const visibleWithdrawals = withdrawals.filter((item) => {
    const matchesStatus = statusFilter === 'TODOS' || item.status === statusFilter;
    const searchable = [
      item.provider_name,
      item.provider_email,
      item.method,
      item.pix_key,
      item.bank_name,
      item.account_number
    ].join(' ').toLocaleLowerCase('pt-BR');
    return matchesStatus && searchable.includes(search.trim().toLocaleLowerCase('pt-BR'));
  });

  function changeStatus(withdrawal, status) {
    if (status === 'PROCESSANDO') return onStatusChange(withdrawal.id, status);
    setPendingAction({ withdrawal, status });
  }

  return (
    <>
      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><Clock3 size={21} /></span>
          <span>Valor em aberto</span>
          <strong>{currency.format(totals.processing)}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><CheckCircle2 size={21} /></span>
          <span>Já pagos</span>
          <strong>{currency.format(totals.paid)}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><XCircle size={21} /></span>
          <span>Recusados</span>
          <strong>{totals.refused}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Solicitações de saque</h2>
            <p>Confira o método cadastrado antes de finalizar o repasse ao prestador.</p>
          </div>
          <span className="withdrawal-queue-count">{pendingCount + inProgressCount} aguardando ação</span>
        </div>

        <div className="withdrawal-toolbar">
          <label className="withdrawal-search">
            <Search size={17} aria-hidden="true" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar prestador, PIX ou banco" aria-label="Buscar solicitações de saque" />
          </label>
          <div className="withdrawal-filters" role="group" aria-label="Filtrar saques por status">
            {[
              ['TODOS', `Todos (${withdrawals.length})`],
              ['SOLICITADO', `Novos (${pendingCount})`],
              ['PROCESSANDO', `Em análise (${inProgressCount})`],
              ['PAGO', `Pagos (${paidCount})`],
              ['RECUSADO', `Recusados (${totals.refused})`]
            ].map(([value, label]) => (
              <button key={value} type="button" className={statusFilter === value ? 'active' : ''} aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <PaginatedList
          items={visibleWithdrawals}
          className="withdrawal-grid"
          label="Paginação de saques"
          emptyContent={withdrawals.length === 0 ? (
            <div className="empty">Nenhum saque solicitado.</div>
          ) : (
            <div className="empty">Nenhuma solicitação encontrada. Ajuste a busca ou o filtro de status.</div>
          )}
          renderItem={(withdrawal) => (
              <article className="withdrawal-card" key={withdrawal.id}>
                <div className="user-card-head">
                  <div>
                    <strong>{withdrawal.provider_name}</strong>
                    <span>{withdrawal.provider_email}</span>
                  </div>
                  <StatusBadge value={withdrawal.status} />
                </div>

                <div className="user-card-stats withdrawal-card-stats">
                  <div>
                    <span>Valor solicitado</span>
                    <strong>{currency.format(withdrawal.amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Método</span>
                    <strong>{formatPayoutMethod(withdrawal.method)}</strong>
                  </div>
                  <div>
                    <span>Solicitado</span>
                    <strong>{formatCell('created_at', withdrawal.created_at)}</strong>
                  </div>
                </div>

                <div className="provider-control-strip">
                  {withdrawal.method === 'PIX' ? (
                    <span>PIX: <strong>{withdrawal.pix_key || 'Não informado'}</strong></span>
                  ) : (
                    <>
                      <span>Banco: <strong>{withdrawal.bank_name || '-'}</strong></span>
                      <span>Agencia: <strong>{withdrawal.agency || '-'}</strong></span>
                      <span>Conta: <strong>{withdrawal.account_number || '-'}</strong></span>
                    </>
                  )}
                  <span>Titular: <strong>{withdrawal.holder_name || '-'}</strong></span>
                  <span>Documento: <strong>{withdrawal.document || '-'}</strong></span>
                </div>

                <div className="card-actions">
                  {withdrawal.status === 'SOLICITADO' && (
                    <button className="primary" type="button" onClick={() => changeStatus(withdrawal, 'PROCESSANDO')}>
                      Iniciar análise
                    </button>
                  )}
                  {['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status) && (
                    <>
                      <button type="button" onClick={() => changeStatus(withdrawal, 'PAGO')}>Marcar como pago</button>
                      <button className="danger" type="button" onClick={() => changeStatus(withdrawal, 'RECUSADO')}>Recusar</button>
                    </>
                  )}
                  {['PAGO', 'RECUSADO'].includes(withdrawal.status) && (
                    <span className="withdrawal-closed-label">Solicitação finalizada</span>
                  )}
                </div>
              </article>
          )}
        />
      </section>
      {pendingAction && (
        <ConfirmDialog
          title={pendingAction.status === 'PAGO' ? 'Confirmar pagamento do saque' : 'Recusar saque'}
          description={`Deseja ${pendingAction.status === 'PAGO' ? 'marcar como pago' : 'recusar'} o saque de ${currency.format(pendingAction.withdrawal.amount || 0)} solicitado por ${pendingAction.withdrawal.provider_name}?`}
          confirmLabel={pendingAction.status === 'PAGO' ? 'Marcar como pago' : 'Recusar saque'}
          danger={pendingAction.status === 'RECUSADO'}
          onCancel={() => setPendingAction(null)}
          onConfirm={() => {
            const { withdrawal, status } = pendingAction;
            setPendingAction(null);
            onStatusChange(withdrawal.id, status);
          }}
        />
      )}
    </>
  );
}

