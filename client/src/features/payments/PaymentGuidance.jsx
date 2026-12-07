const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function PaymentGuidance({ payment, compact = false }) {
  if (!payment) return null;

  const method = payment.method || payment.payment_method;
  const provider = payment.provider || payment.payment_provider;
  const status = payment.status || payment.payment_status;
  const checkoutUrl = payment.checkout_url;
  const amount = Number(payment.amount ?? payment.total_amount ?? 0);
  const compactClass = compact ? 'compact-payment-guidance' : '';
  const className = `payment-method-note payment-guidance ${compactClass}`;

  if (method === 'DINHEIRO') {
    return (
      <div className={className}>
        <strong>Pagamento direto com o prestador</strong>
        <span>Combine o pagamento de {currency.format(amount)} diretamente com o prestador no atendimento; essa transação acontece fora do aplicativo.</span>
      </div>
    );
  }

  if (checkoutUrl && status !== 'PAGO') {
    return (
      <div className={className}>
        <strong>Pagamento aguardando conclusão</strong>
        <span>Continue no ambiente seguro do provedor para pagar {currency.format(amount)}. A confirmação será atualizada automaticamente.</span>
        <a className="primary" href={checkoutUrl} target="_blank" rel="noreferrer">Continuar pagamento</a>
      </div>
    );
  }

  if (provider === 'DEMO' && method === 'BOLETO') {
    return (
      <div className={`form-note warning payment-guidance ${compactClass}`} role="note">
        <strong>Boleto de demonstração</strong>
        <span>Este código não representa uma cobrança real. Não pague esse boleto.</span>
      </div>
    );
  }

  if (provider === 'DEMO' && ['CARTAO_CREDITO', 'CARTAO_DEBITO'].includes(method)) {
    return (
      <div className={`form-note warning payment-guidance ${compactClass}`} role="note">
        <strong>Pagamento simulado</strong>
        <span>Nenhuma cobrança real foi feita. Não informe dados reais de cartão no modo de demonstração.</span>
      </div>
    );
  }

  if (['CARTAO_CREDITO', 'CARTAO_DEBITO'].includes(method) && status === 'PENDENTE') {
    return (
      <div className={className}>
        <strong>Pagamento em processamento</strong>
        <span>O status será atualizado assim que o provedor confirmar a transação.</span>
      </div>
    );
  }

  return null;
}
