export function normalizeDateInput(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function getBoletoDueDate(boleto) {
  return boleto?.due_date || boleto?.boleto_due_date || boleto?.expires_at || '';
}

export function isBoletoOverdue(boleto, now = Date.now()) {
  if ((boleto?.boletoStatus || boleto?.status || boleto?.payment_status) !== 'PENDENTE') return false;
  const dueDate = normalizeDateInput(getBoletoDueDate(boleto));
  if (!dueDate) return false;
  return new Date(`${dueDate}T23:59:59`).getTime() < now;
}

export function sortBoletosByPriority(a, b, now = Date.now()) {
  const statusPriority = Number(isBoletoOverdue(b, now)) - Number(isBoletoOverdue(a, now));
  if (statusPriority !== 0) return statusPriority;
  const pendingPriority = Number(b.boletoStatus === 'PENDENTE') - Number(a.boletoStatus === 'PENDENTE');
  if (pendingPriority !== 0) return pendingPriority;
  const aDate = new Date(normalizeDateInput(getBoletoDueDate(a)) || '9999-12-31').getTime();
  const bDate = new Date(normalizeDateInput(getBoletoDueDate(b)) || '9999-12-31').getTime();
  return aDate - bDate;
}

export function formatPaymentMethod(value) {
  const labels = {
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de débito',
    DINHEIRO: 'Dinheiro',
    BOLETO: 'Boleto',
    CONTA_BANCARIA: 'Conta bancária'
  };

  return labels[value] || value || '-';
}

export function formatFeeStatus(value) {
  const labels = {
    NAO_APLICA: 'Não aplica',
    DESCONTADA: 'Descontada',
    PENDENTE: 'Pendente'
  };

  return labels[value] || value || '-';
}
