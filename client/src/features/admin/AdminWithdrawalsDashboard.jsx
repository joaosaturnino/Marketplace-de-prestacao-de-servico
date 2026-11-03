import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { formatCell } from '../../components/DataTable.jsx';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPayoutMethod(value) {
  return { PIX: 'PIX', CONTA_BANCARIA: 'Conta bancária' }[value] || value || '-';
}

export function AdminWithdrawalsDashboard({ withdrawals, onStatusChange }) {
  const totals = {
    processing: withdrawals
      .filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status))
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    paid: withdrawals
      .filter((item) => item.status === 'PAGO')
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    refused: withdrawals.filter((item) => item.status === 'RECUSADO').length
  };

  function changeStatus(withdrawal, status) {
    if (status === 'PROCESSANDO') return onStatusChange(withdrawal.id, status);
    const action = status === 'PAGO' ? 'marcar como pago' : 'recusar';
    const confirmed = window.confirm(`Deseja ${action} o saque de ${currency.format(withdrawal.amount || 0)} solicitado por ${withdrawal.provider_name}?`);
    if (confirmed) onStatusChange(withdrawal.id, status);
  }

  return (
    <>
      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><Clock3 size={21} /></span>
          <span>Em processamento</span>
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
        </div>

        <div className="withdrawal-grid">
          {withdrawals.length === 0 ? (
            <div className="empty">Nenhum saque solicitado.</div>
          ) : (
            withdrawals.map((withdrawal) => (
              <article className="withdrawal-card" key={withdrawal.id}>
                <div className="user-card-head">
                  <div>
                    <strong>{withdrawal.provider_name}</strong>
                    <span>{withdrawal.provider_email}</span>
                  </div>
                  <StatusBadge value={withdrawal.status} />
                </div>

                <div className="user-card-stats">
                  <div>
                    <span>Valor</span>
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
                  <button
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => changeStatus(withdrawal, 'PROCESSANDO')}
                  >
                    Processando
                  </button>
                  <button
                    className="primary"
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => changeStatus(withdrawal, 'PAGO')}
                  >
                    Marcar pago
                  </button>
                  <button
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => changeStatus(withdrawal, 'RECUSADO')}
                  >
                    Recusar
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

