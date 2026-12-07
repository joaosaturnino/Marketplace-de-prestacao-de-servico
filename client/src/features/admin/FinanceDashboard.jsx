import { useState } from 'react';
import { Banknote, CheckCircle2, Clock3, ReceiptText, WalletCards } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { DataTable, formatCell } from '../../components/DataTable.jsx';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPaymentMethod(value) {
  return {
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de débito',
    DINHEIRO: 'Dinheiro',
    BOLETO: 'Boleto',
    CONTA_BANCARIA: 'Conta bancária'
  }[value] || value || '-';
}

function formatFeeStatus(value) {
  return {
    NAO_APLICA: 'Não aplica',
    DESCONTADA: 'Descontada',
    PENDENTE: 'Pendente'
  }[value] || value || '-';
}

export function FinanceDashboard({ requests, transactions, totals, onConfirmPayment }) {
  const [pendingPayment, setPendingPayment] = useState(null);
  const statusRows = [
    { label: 'Pagamentos confirmados', value: totals.paidCount, amount: totals.paid, icon: CheckCircle2 },
    { label: 'Aguardando confirmação', value: totals.pendingCount, amount: totals.pending, icon: Clock3 },
    { label: 'Receita da plataforma', value: 'taxas variáveis', amount: totals.platform, icon: Banknote },
    { label: 'Repasse a prestadores', value: requests.length, amount: totals.payable, icon: WalletCards }
  ];

  function confirmPayment(request) {
    setPendingPayment(request);
  }

  return (
    <>
      <section className="finance-grid">
        <article className="finance-hero">
          <span className="eyebrow"><ReceiptText size={16} /> Resumo financeiro</span>
          <h3>{currency.format(totals.gross)}</h3>
          <p>Volume bruto registrado nas solicitações da plataforma.</p>
          <div className="finance-split">
            <div>
              <span>Pago</span>
              <strong>{currency.format(totals.paid)}</strong>
            </div>
            <div>
              <span>Pendente</span>
              <strong>{currency.format(totals.pending)}</strong>
            </div>
          </div>
        </article>

        <section className="finance-status">
          {statusRows.map((item) => {
            const Icon = item.icon;
            return (
              <article className="finance-status-item" key={item.label}>
                <span className="metric-icon"><Icon size={20} /></span>
                <div>
                  <span>{item.label}</span>
                  <strong>{currency.format(item.amount)}</strong>
                  <small>{item.value}</small>
                </div>
              </article>
            );
          })}
        </section>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Conciliação de pagamentos</h2>
            <p>Confira o valor pago pelo cliente, a taxa da plataforma e o repasse do prestador.</p>
          </div>
        </div>

        <PaginatedList
          items={requests}
          className="finance-table"
          label="Paginação da conciliação de pagamentos"
          emptyContent={<div className="empty">Nenhum pagamento encontrado.</div>}
          renderItem={(request) => (
              <article className="finance-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.client_name} para {request.provider_name}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Cliente</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Taxa</span>
                    <strong>{currency.format(request.platform_fee || 0)}</strong>
                    <small>{Number(request.service_fee_rate || 0).toFixed(2)}%</small>
                  </div>
                  <div>
                    <span>Repasse</span>
                    <strong>{currency.format(request.provider_amount || 0)}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : formatPaymentMethod(request.payment_method || 'PIX')}</small>
                  {request.provider_fee_status && request.provider_fee_status !== 'NAO_APLICA' && (
                    <small>Taxa dinheiro: {formatFeeStatus(request.provider_fee_status)}</small>
                  )}
                  <button type="button" disabled={request.payment_status === 'PAGO'} onClick={() => confirmPayment(request)}>
                    {request.payment_status === 'PAGO' ? 'Confirmado' : 'Confirmar'}
                  </button>
                </div>
              </article>
          )}
        />
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Livro de transações</h2>
            <p>Lançamentos gerados automaticamente quando um pagamento é confirmado.</p>
          </div>
        </div>
        <DataTable rows={transactions} columns={['request_id', 'type', 'description', 'amount', 'created_at']} />
      </section>
      {pendingPayment && (
        <ConfirmDialog
          title="Confirmar pagamento"
          description={`Confirma o pagamento de ${currency.format(pendingPayment.total_amount || 0)} referente a ${pendingPayment.service_title}?`}
          confirmLabel="Confirmar pagamento"
          onCancel={() => setPendingPayment(null)}
          onConfirm={() => {
            const requestId = pendingPayment.id;
            setPendingPayment(null);
            onConfirmPayment(requestId);
          }}
        />
      )}
    </>
  );
}

