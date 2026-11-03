export function normalizeCouponCode(value) {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
}

export function calculateCouponDiscount(subtotalValue, coupon) {
  const subtotal = Number(subtotalValue);
  if (!Number.isFinite(subtotal) || subtotal < 0) throw new TypeError('Subtotal inválido.');
  if (!coupon) return 0;

  const minimum = Number(coupon.minimum_order_value || 0);
  if (subtotal < minimum) return 0;

  const value = Number(coupon.discount_value || 0);
  const raw = coupon.discount_type === 'FIXO' ? value : subtotal * (value / 100);
  const maximum = coupon.maximum_discount === null || coupon.maximum_discount === undefined
    ? raw
    : Math.min(raw, Number(coupon.maximum_discount));
  return Number(Math.max(0, Math.min(subtotal, maximum)).toFixed(2));
}

export function validateCouponAvailability(coupon, { subtotal, userUses = 0, now = new Date() }) {
  if (!coupon || !coupon.is_active) return 'Cupom inexistente ou inativo.';
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return 'Este cupom ainda não está disponível.';
  if (coupon.ends_at && new Date(coupon.ends_at) < now) return 'Este cupom expirou.';
  if (coupon.usage_limit !== null && coupon.usage_limit !== undefined && Number(coupon.uses_count) >= Number(coupon.usage_limit)) return 'O limite de utilizações deste cupom foi atingido.';
  if (Number(userUses) >= Number(coupon.per_user_limit || 1)) return 'Você já atingiu o limite de uso deste cupom.';
  if (Number(subtotal) < Number(coupon.minimum_order_value || 0)) return `Pedido mínimo de R$ ${Number(coupon.minimum_order_value || 0).toFixed(2).replace('.', ',')} para este cupom.`;
  return null;
}
