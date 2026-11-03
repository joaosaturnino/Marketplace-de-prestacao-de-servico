const DEFAULT_SERVICE_FEE_RATE = 12;

function normalizeRate(value) {
  if (value === null || value === undefined || value === '') return null;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : null;
}

export function resolveServiceFeeRate(serviceRate, providerRate, planRate, fallbackRate = DEFAULT_SERVICE_FEE_RATE) {
  return normalizeRate(serviceRate) ?? normalizeRate(providerRate) ?? normalizeRate(planRate) ?? fallbackRate;
}

export function calculateServiceAmounts(total, serviceRate, providerRate, planRate) {
  const totalAmount = Number(total);
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    throw new TypeError('O valor total do serviço deve ser um número positivo.');
  }

  const serviceFeeRate = resolveServiceFeeRate(serviceRate, providerRate, planRate);
  const platformFee = Number((totalAmount * (serviceFeeRate / 100)).toFixed(2));
  const providerAmount = Number((totalAmount - platformFee).toFixed(2));

  return { totalAmount, serviceFeeRate, platformFee, providerAmount };
}

