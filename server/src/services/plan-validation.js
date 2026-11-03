const roles = new Set(['CLIENTE', 'PRESTADOR']);

function resultError(message) {
  return { error: message, value: null };
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function decimal(value, { label, invalidMessage = `${label} inválido.`, min = 0, max = Number.POSITIVE_INFINITY, integer = false }) {
  if (value === '' || value === null || value === undefined) return resultError(`Informe ${label}.`);
  const normalized = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(normalized) || normalized < min || normalized > max || (integer && !Number.isInteger(normalized))) {
    return resultError(invalidMessage);
  }
  return { error: null, value: normalized };
}

function optionalLimit(value, label) {
  if (value === '' || value === null || value === undefined) return { error: null, value: null };
  return decimal(value, { label, min: 1, integer: true });
}

function boolean(value, fallback) {
  if (value === undefined) return { error: null, value: fallback };
  if (value === true || value === false) return { error: null, value };
  if (value === 1 || value === '1' || value === 'true') return { error: null, value: true };
  if (value === 0 || value === '0' || value === 'false') return { error: null, value: false };
  return resultError('Status do plano inválido.');
}

export function validatePlanCreate(input = {}) {
  const targetRole = input.targetRole || 'PRESTADOR';
  if (!roles.has(targetRole)) return resultError('Público do plano inválido.');

  const name = text(input.name);
  const description = text(input.description);
  if (!name || !description || input.monthlyPrice === undefined) {
    return resultError('Nome, descrição e mensalidade são obrigatórios.');
  }

  const monthlyPrice = decimal(input.monthlyPrice, { label: 'Mensalidade', invalidMessage: 'Mensalidade inválida.', min: 0 });
  if (monthlyPrice.error) return monthlyPrice;
  const rawCommissionRate = input.commissionRate === '' || input.commissionRate === null || input.commissionRate === undefined ? 0 : input.commissionRate;
  const commissionRate = decimal(rawCommissionRate, { label: 'Comissão', invalidMessage: 'Comissão inválida.', min: 0, max: 100 });
  if (commissionRate.error) return commissionRate;
  const lateFeeRate = decimal(input.lateFeeRate ?? 0, { label: 'Multa por vencimento', invalidMessage: 'Multa por vencimento inválida.', min: 0, max: 100 });
  if (lateFeeRate.error) return lateFeeRate;
  const billingDueDays = decimal(input.billingDueDays ?? 3, { label: 'Vencimento do boleto', min: 1, max: 90, integer: true });
  if (billingDueDays.error) return billingDueDays;
  const maxServices = optionalLimit(input.maxServices, 'Limite de serviços');
  if (maxServices.error) return maxServices;
  const maxRequestsPerMonth = optionalLimit(input.maxRequestsPerMonth, 'Limite de solicitações mensais');
  if (maxRequestsPerMonth.error) return maxRequestsPerMonth;
  const isActive = boolean(input.isActive, true);
  if (isActive.error) return isActive;

  return {
    error: null,
    value: {
      name,
      description,
      targetRole,
      monthlyPrice: monthlyPrice.value,
      commissionRate: targetRole === 'PRESTADOR' ? commissionRate.value : 0,
      lateFeeRate: lateFeeRate.value,
      billingDueDays: billingDueDays.value,
      maxServices: targetRole === 'PRESTADOR' ? maxServices.value : null,
      maxRequestsPerMonth: targetRole === 'CLIENTE' ? maxRequestsPerMonth.value : null,
      supportLevel: text(input.supportLevel) || 'Padrão',
      isActive: isActive.value
    }
  };
}

export function validatePlanPatch(input = {}) {
  const value = {};

  if (input.name !== undefined) {
    value.name = text(input.name);
    if (!value.name) return resultError('Nome do plano é obrigatório.');
  }
  if (input.description !== undefined) {
    value.description = text(input.description);
    if (!value.description) return resultError('Descrição do plano é obrigatória.');
  }
  if (input.targetRole !== undefined) {
    if (!roles.has(input.targetRole)) return resultError('Público do plano inválido.');
    value.targetRole = input.targetRole;
  }

  const numericFields = [
    ['monthlyPrice', 'Mensalidade', { invalidMessage: 'Mensalidade inválida.', min: 0 }],
    ['commissionRate', 'Comissão', { invalidMessage: 'Comissão inválida.', min: 0, max: 100 }],
    ['lateFeeRate', 'Multa por vencimento', { invalidMessage: 'Multa por vencimento inválida.', min: 0, max: 100 }],
    ['billingDueDays', 'Vencimento do boleto', { min: 1, max: 90, integer: true }]
  ];
  for (const [field, label, options] of numericFields) {
    if (input[field] === undefined) continue;
    const rawValue = field === 'commissionRate' && (input[field] === '' || input[field] === null) ? 0 : input[field];
    const normalized = decimal(rawValue, { label, ...options });
    if (normalized.error) return normalized;
    value[field] = normalized.value;
  }

  for (const [field, label] of [['maxServices', 'Limite de serviços'], ['maxRequestsPerMonth', 'Limite de solicitações mensais']]) {
    if (input[field] === undefined) continue;
    const normalized = optionalLimit(input[field], label);
    if (normalized.error) return normalized;
    value[field] = normalized.value;
  }

  if (input.supportLevel !== undefined) value.supportLevel = text(input.supportLevel) || 'Padrão';
  if (input.isActive !== undefined) {
    const isActive = boolean(input.isActive);
    if (isActive.error) return isActive;
    value.isActive = isActive.value;
  }

  if (value.targetRole === 'CLIENTE') {
    value.commissionRate = 0;
    value.maxServices = null;
  } else if (value.targetRole === 'PRESTADOR') {
    value.maxRequestsPerMonth = null;
  }

  return { error: null, value };
}
