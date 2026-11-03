export function formatRequestLimit(value) {
  return value === null || value === undefined ? 'Solicitações ilimitadas' : `${value} solicitações por mês`;
}

export function formatPlanLimit(value) {
  return value === null || value === undefined ? 'Serviços ilimitados' : `${value} serviços`;
}

export function formatDateOnly(value) {
  if (!value) return 'Não agendada';
  return new Date(value).toLocaleDateString('pt-BR');
}

export function formatTimeOnly(value) {
  if (!value) return '-';
  return new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function formatRatingAverage(reviews) {
  if (!reviews.length) return '-';
  const average = reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length;
  return average.toFixed(1);
}
