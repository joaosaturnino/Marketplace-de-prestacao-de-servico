function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function parseAdminDateRange({ startDate = '', endDate = '' } = {}) {
  if ((startDate && (typeof startDate !== 'string' || !isValidDate(startDate)))
    || (endDate && (typeof endDate !== 'string' || !isValidDate(endDate)))) {
    const error = new Error('Informe as datas no formato AAAA-MM-DD.');
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }
  if (startDate && endDate && startDate > endDate) {
    const error = new Error('A data inicial não pode ser posterior à data final.');
    error.statusCode = 400;
    error.expose = true;
    throw error;
  }
  return { startDate, endDate };
}

export function calculateOperationalMetrics({
  total_requests = 0,
  provider_responded_requests = 0,
  cancelled_requests = 0,
  completed_requests = 0
} = {}) {
  const total = Number(total_requests) || 0;
  const rate = (count) => total ? Number(((Number(count) || 0) * 100 / total).toFixed(2)) : 0;
  return {
    provider_response_rate: rate(provider_responded_requests),
    cancellation_rate: rate(cancelled_requests),
    booking_conversion_rate: rate(completed_requests)
  };
}
