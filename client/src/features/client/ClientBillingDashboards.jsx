import { ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { formatCell } from '../../components/DataTable.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { PlanBoleto } from '../payments/PlanBoleto.jsx';
import { formatPaymentMethod, isBoletoOverdue, sortBoletosByPriority } from '../../utils/commerce.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function ClientPaymentsDashboard({ requests, onConfirmPix, enableDemoPayments = false }) {
  const [filter, setFilter] = useState('TODOS');
  const visibleRequests = filter === 'TODOS'
    ? requests
    : requests.filter((request) => (request.payment_status || 'PENDENTE') === filter);

  return (
    <section className="section active-section">
      <div className="section-heading">
        <div>
          <h2>Pagamentos dos serviços</h2>
          <p>Acompanhe PIX, boleto, cartão e dinheiro, incluindo pagamentos pendentes e comprovação interna.</p>
        </div>
        <div className="segmented inline-segmented">
          {['TODOS', 'PENDENTE', 'PAGO', 'ESTORNADO'].map((status) => (
            <button className={filter === status ? 'active' : ''} type="button" key={status} onClick={() => setFilter(status)}>
              {status === 'TODOS' ? 'Todos' : status}
            </button>
          ))}
        </div>
      </div>

      <PaginatedList
        items={visibleRequests}
        className="finance-table"
        label="Paginação dos pagamentos"
        emptyContent={<div className="empty">Nenhum pagamento encontrado.</div>}
        renderItem={(request) => {
            const canConfirm = enableDemoPayments && request.payment_provider === 'DEMO' && ['PIX', 'BOLETO'].includes(request.payment_method) && request.payment_status !== 'PAGO';
            const reference = request.pix_code || request.boleto_code || request.card_last4 || '-';
            return (
              <article className="finance-row payment-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.provider_name} - {formatPaymentMethod(request.payment_method)}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Total</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Pagamento</span>
                    <strong>{request.payment_status || 'PENDENTE'}</strong>
                  </div>
                  <div>
                    <span>Referência</span>
                    <strong>{reference}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  {canConfirm ? (
                    <button type="button" onClick={() => onConfirmPix(request.id)}>Confirmar {request.payment_method === 'BOLETO' ? 'boleto' : 'PIX'}</button>
                  ) : (
                    <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : 'Aguardando'}</small>
                  )}
                </div>
                {request.pix_qr_payload && request.payment_status !== 'PAGO' && (
                  <div className="pix-box compact-pix">
                    <div className="pix-qr">{request.pix_code}</div>
                    <span>{request.pix_qr_payload}</span>
                  </div>
                )}
                {request.boleto_digitable_line && request.payment_status !== 'PAGO' && (
                  <PlanBoleto payment={request} title="Boleto do serviço" description="Cobrança gerada para esta solicitação." compact />
                )}
              </article>
            );
        }}
      />
    </section>
  );
}

export function BoletoDashboard({ requests = [], billings = [], admin = false, onConfirmPayment, onBillingStatusChange, enableDemoPayments = false }) {
  const [filter, setFilter] = useState('TODOS');
  const serviceBoletos = requests.filter((request) => request.payment_method === 'BOLETO' && request.boleto_digitable_line);
  const planBoletos = billings.filter((billing) => billing.boleto_digitable_line || billing.digitable_line);
  const allBoletos = [
    ...serviceBoletos.map((boleto) => ({ ...boleto, boletoType: 'SERVICO', boletoStatus: boleto.payment_status || 'PENDENTE' })),
    ...planBoletos.map((boleto) => ({ ...boleto, boletoType: 'PLANO', boletoStatus: boleto.status || 'PENDENTE' }))
  ].sort(sortBoletosByPriority);
  const visibleBoletos = allBoletos.filter((boleto) => {
    if (filter === 'TODOS') return true;
    if (filter === 'VENCIDO') return isBoletoOverdue(boleto);
    return boleto.boletoStatus === filter;
  });
  const pendingCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'PENDENTE').length;
  const paidCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'PAGO').length;
  const overdueCount = allBoletos.filter(isBoletoOverdue).length;
  const canceledCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'CANCELADO').length;
  const totalAmount = allBoletos.reduce((total, boleto) => total + Number(boleto.amount || boleto.total_amount || 0), 0);

  return (
    <section className="section active-section boleto-dashboard">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><ReceiptText size={16} /> Central financeira</span>
          <h2>Boletos</h2>
          <p>Encontre suas cobranças, copie os dados de pagamento e acompanhe o vencimento em um só lugar.</p>
        </div>
      </div>

      <section className="boleto-dashboard-summary">
        <article><span>Total em boletos</span><strong>{currency.format(totalAmount)}</strong></article>
        <article><span>Pendentes</span><strong>{pendingCount}</strong></article>
        <article><span>Vencidos</span><strong>{overdueCount}</strong></article>
        <article><span>Pagos</span><strong>{paidCount}</strong></article>
        <article><span>Cancelados</span><strong>{canceledCount}</strong></article>
      </section>

      <div className="boleto-filters" role="group" aria-label="Filtrar boletos">
        {[
          ['TODOS', 'Todos'],
          ['PENDENTE', 'Pendentes'],
          ['VENCIDO', 'Vencidos'],
          ['PAGO', 'Pagos'],
          ['CANCELADO', 'Cancelados']
        ].map(([value, label]) => (
          <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      <PaginatedList
        items={visibleBoletos}
        className="boleto-dashboard-list"
        label="Paginação de boletos"
        emptyContent={<div className="empty">Nenhum boleto encontrado para este filtro.</div>}
        renderItem={(boleto) => (
            <article className="boleto-dashboard-item" key={`${boleto.boletoType}-${boleto.id}`}>
              <div className="boleto-dashboard-item-head">
                <div>
                  <span className="eyebrow">{boleto.boletoType === 'PLANO' ? 'Boleto de plano' : 'Boleto de serviço'}</span>
                  <h3>{boleto.plan_name || boleto.service_title || 'Cobrança'}</h3>
                  <p>{boleto.boletoType === 'PLANO' ? boleto.user_email || 'Assinatura da plataforma' : boleto.provider_name || boleto.client_name || 'Solicitação de serviço'}</p>
                </div>
                <StatusBadge value={isBoletoOverdue(boleto) ? 'VENCIDO' : boleto.boletoStatus} />
              </div>
              <PlanBoleto
                payment={boleto}
                title={boleto.boletoType === 'PLANO' ? `Boleto ${boleto.plan_name || ''}` : 'Boleto do serviço'}
                description={boleto.boletoType === 'PLANO' ? 'Cobrança da assinatura do plano.' : 'Cobrança gerada para esta solicitação de serviço.'}
                compact
              />
              <div className="boleto-dashboard-actions">
                {boleto.boletoType === 'SERVICO' && boleto.payment_provider === 'DEMO' && enableDemoPayments && boleto.boletoStatus === 'PENDENTE' && onConfirmPayment && (
                  <button className="primary" type="button" onClick={() => onConfirmPayment(boleto.id)}>Confirmar boleto de demonstração</button>
                )}
                {admin && boleto.boletoType === 'PLANO' && boleto.boletoStatus === 'PENDENTE' && onBillingStatusChange && (
                  <>
                    <button className="primary" type="button" onClick={() => onBillingStatusChange(boleto.id, 'PAGO')}>Marcar pago</button>
                    <button type="button" onClick={() => onBillingStatusChange(boleto.id, 'CANCELADO')}>Cancelar</button>
                  </>
                )}
              </div>
            </article>
        )}
      />
    </section>
  );
}
