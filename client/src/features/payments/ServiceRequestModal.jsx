import { PlanBoleto } from './PlanBoleto.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const paymentNotes = {
  PIX: ['Pagamento por PIX', 'Pague pelo aplicativo do seu banco. O status será atualizado após a confirmação.'],
  BOLETO: ['Pagamento por boleto', 'A solicitação fica pendente até a confirmação do pagamento.'],
  CARTAO_CREDITO: ['Cartão em ambiente seguro', 'O pagamento será processado pelo provedor seguro.'],
  CARTAO_DEBITO: ['Cartão em ambiente seguro', 'O pagamento será processado pelo provedor seguro.'],
  DINHEIRO: ['Dinheiro direto ao prestador', 'A taxa da plataforma será descontada do saldo do prestador. Se não houver saldo, fica pendente para o próximo repasse.']
};

export function ServiceRequestModal({
  selected,
  form,
  setForm,
  couponPreview,
  setCouponPreview,
  paymentResult,
  requesting,
  onValidateCoupon,
  onSubmit,
  onConfirmDemoPayment,
  enableDemoPayments = false,
  onClose
}) {
  if (!selected) return null;
  const paymentNote = paymentNotes[form.paymentMethod];
  const discountAmount = Number(couponPreview?.discountAmount || 0);
  const totalAmount = Number(couponPreview?.totalAmount ?? selected.price);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal" onSubmit={onSubmit} aria-label={`Solicitar ${selected.title}`}>
        <h3>Solicitar {selected.title}</h3>
        <label>Data e horário<input type="datetime-local" value={form.scheduledAt} onChange={(event) => update('scheduledAt', event.target.value)} /></label>
        <label>Endereço<input value={form.address} onChange={(event) => update('address', event.target.value)} /></label>
        <label>Observações<textarea value={form.notes} onChange={(event) => update('notes', event.target.value)} /></label>
        <div className="coupon-entry">
          <label>Cupom de desconto<input value={form.couponCode} onChange={(event) => { update('couponCode', event.target.value.toUpperCase()); setCouponPreview(null); }} placeholder="Ex.: BEMVINDO20" maxLength="40" /></label>
          <button type="button" onClick={onValidateCoupon}>Aplicar cupom</button>
        </div>
        {couponPreview && (
          <div className="coupon-preview">
            <strong>{couponPreview.code} aplicado</strong><span>{couponPreview.description}</span>
            <small>De {currency.format(couponPreview.subtotal)} por {currency.format(couponPreview.totalAmount)} · economia de {currency.format(couponPreview.discountAmount)}</small>
          </div>
        )}
        <div className="payment-method-note request-cost-summary" aria-label="Resumo do valor do serviço">
          <strong>Resumo do serviço</strong>
          <span><span>Valor do serviço</span><strong>{currency.format(selected.price)}</strong></span>
          {discountAmount > 0 && <span><span>Desconto do cupom</span><strong>- {currency.format(discountAmount)}</strong></span>}
          <span><span>Total a pagar</span><strong>{currency.format(totalAmount)}</strong></span>
          <small>A taxa da plataforma é descontada do repasse do prestador e não é acrescentada ao valor do cliente.</small>
        </div>
        <label>Pagamento<select value={form.paymentMethod} onChange={(event) => update('paymentMethod', event.target.value)}>
          <option value="PIX">PIX</option><option value="BOLETO">Boleto</option><option value="CARTAO_CREDITO">Cartão de crédito</option><option value="CARTAO_DEBITO">Cartão de débito</option><option value="DINHEIRO">Dinheiro</option>
        </select></label>
        {paymentNote && <div className="payment-method-note"><strong>{paymentNote[0]}</strong><span>{paymentNote[1]}</span></div>}
        {paymentResult?.pix_qr_payload && (
          <div className="pix-box"><div className="pix-qr" aria-label="Código PIX">{paymentResult.pix_code}</div><div><strong>PIX gerado</strong><span>{paymentResult.pix_qr_payload}</span><small>O pedido fica pendente até a confirmação do pagamento.</small></div></div>
        )}
        {paymentResult?.checkout_url && <div className="payment-method-note"><strong>Checkout seguro disponível</strong><span>O pagamento será confirmado automaticamente pelo provedor após a conclusão.</span><a className="primary" href={paymentResult.checkout_url} target="_blank" rel="noreferrer">Continuar para pagamento</a></div>}
        {(paymentResult?.digitable_line || paymentResult?.boleto_digitable_line) && <PlanBoleto payment={paymentResult} title="Boleto do serviço" description="Use a linha digitável para pagar a solicitação." compact />}
        <div className="modal-actions">
          <button type="button" onClick={onClose}>Cancelar</button>
          {paymentResult && enableDemoPayments && paymentResult.provider === 'DEMO' && ['PIX', 'BOLETO'].includes(paymentResult.method)
            ? <button className="primary" type="button" onClick={onConfirmDemoPayment}>Confirmar pagamento de demonstração</button>
            : paymentResult
              ? <button className="primary" type="button" onClick={onClose}>Concluir</button>
              : <button className="primary" type="submit" disabled={requesting}>{requesting ? 'Processando...' : 'Confirmar solicitação'}</button>}
        </div>
      </form>
    </div>
  );
}
