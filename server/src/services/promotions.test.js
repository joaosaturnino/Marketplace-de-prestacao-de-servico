import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCouponDiscount, normalizeCouponCode, validateCouponAvailability } from './promotions.js';

test('normaliza códigos promocionais', () => {
  assert.equal(normalizeCouponCode(' bem-vindo 20! '), 'BEM-VINDO20');
});

test('calcula desconto percentual com teto', () => {
  assert.equal(calculateCouponDiscount(200, { discount_type: 'PERCENTUAL', discount_value: 20, maximum_discount: 30 }), 30);
});

test('calcula desconto fixo sem ultrapassar o subtotal', () => {
  assert.equal(calculateCouponDiscount(25, { discount_type: 'FIXO', discount_value: 50 }), 25);
});

test('valida período, pedido mínimo e limite individual', () => {
  const coupon = { is_active: 1, starts_at: null, ends_at: null, usage_limit: 10, uses_count: 1, per_user_limit: 1, minimum_order_value: 100 };
  assert.match(validateCouponAvailability(coupon, { subtotal: 50 }), /mínimo/);
  assert.match(validateCouponAvailability(coupon, { subtotal: 150, userUses: 1 }), /limite de uso/);
  assert.equal(validateCouponAvailability(coupon, { subtotal: 150, userUses: 0 }), null);
});
