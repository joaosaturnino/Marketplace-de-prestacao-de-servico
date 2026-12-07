export function parseWithdrawalAmount(value) {
  const amount = Number(String(value).replace(',', '.'));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}
