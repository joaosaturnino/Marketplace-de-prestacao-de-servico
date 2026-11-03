import { Router } from 'express';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { calculateCouponDiscount, normalizeCouponCode, validateCouponAvailability } from '../services/promotions.js';

const router = Router();

function parseCoupon(body) {
  const code = normalizeCouponCode(body.code);
  const description = String(body.description || '').trim().slice(0, 255);
  const discountType = body.discountType === 'FIXO' ? 'FIXO' : 'PERCENTUAL';
  const discountValue = Number(body.discountValue);
  const minimumOrderValue = Number(body.minimumOrderValue || 0);
  const maximumDiscount = body.maximumDiscount === '' || body.maximumDiscount === null || body.maximumDiscount === undefined ? null : Number(body.maximumDiscount);
  const usageLimit = body.usageLimit === '' || body.usageLimit === null || body.usageLimit === undefined ? null : Number(body.usageLimit);
  const perUserLimit = Number(body.perUserLimit || 1);
  const startsAt = body.startsAt ? new Date(body.startsAt) : null;
  const endsAt = body.endsAt ? new Date(body.endsAt) : null;
  const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

  if (code.length < 3 || !description) return { error: 'Informe um código com ao menos 3 caracteres e uma descrição.' };
  if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'PERCENTUAL' && discountValue > 100)) return { error: 'Informe um desconto válido.' };
  if (!Number.isFinite(minimumOrderValue) || minimumOrderValue < 0) return { error: 'O pedido mínimo não pode ser negativo.' };
  if (maximumDiscount !== null && (!Number.isFinite(maximumDiscount) || maximumDiscount <= 0)) return { error: 'O teto do desconto deve ser positivo.' };
  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) return { error: 'O limite total deve ser um número inteiro positivo.' };
  if (!Number.isInteger(perUserLimit) || perUserLimit < 1) return { error: 'O limite por cliente deve ser um número inteiro positivo.' };
  if ((startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime()))) return { error: 'Informe datas válidas para a campanha.' };
  if (startsAt && endsAt && startsAt >= endsAt) return { error: 'A data final deve ser posterior à data inicial.' };

  return { code, description, discountType, discountValue, minimumOrderValue, maximumDiscount, usageLimit, perUserLimit, startsAt, endsAt, isActive };
}

router.post('/validate', authenticate, authorize('CLIENTE'), async (req, res, next) => {
  try {
    const code = normalizeCouponCode(req.body.code);
    const subtotal = Number(req.body.subtotal);
    if (!code || !Number.isFinite(subtotal) || subtotal < 0) return res.status(400).json({ message: 'Informe o cupom e o valor do serviço.' });

    const rows = await query('SELECT * FROM coupons WHERE code = ? LIMIT 1', [code]);
    const coupon = rows[0];
    const uses = coupon
      ? await query('SELECT COUNT(*) AS total FROM coupon_redemptions WHERE coupon_id = ? AND user_id = ?', [coupon.id, req.user.id])
      : [{ total: 0 }];
    const error = validateCouponAvailability(coupon, { subtotal, userUses: Number(uses[0]?.total || 0) });
    if (error) return res.status(422).json({ message: error });

    const discountAmount = calculateCouponDiscount(subtotal, coupon);
    return res.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      subtotal,
      discountAmount,
      totalAmount: Number((subtotal - discountAmount).toFixed(2))
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/', authenticate, authorize('ADMIN'), async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.*, u.name AS created_by_name,
        (SELECT COUNT(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id) AS redemptions_count,
        COALESCE((SELECT SUM(cr.discount_amount) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id), 0) AS granted_discount
      FROM coupons c
      LEFT JOIN users u ON u.id = c.created_by
      ORDER BY c.created_at DESC`
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const coupon = parseCoupon(req.body);
  if (coupon.error) return res.status(400).json({ message: coupon.error });
  try {
    const result = await query(
      `INSERT INTO coupons
        (code, description, discount_type, discount_value, minimum_order_value, maximum_discount, usage_limit, per_user_limit, starts_at, ends_at, is_active, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [coupon.code, coupon.description, coupon.discountType, coupon.discountValue, coupon.minimumOrderValue, coupon.maximumDiscount, coupon.usageLimit, coupon.perUserLimit, coupon.startsAt, coupon.endsAt, coupon.isActive, req.user.id]
    );
    await auditEvent(req, 'ADMIN_COUPON_CREATED', { metadata: { couponId: result.insertId, code: coupon.code } });
    return res.status(201).json({ id: result.insertId, message: 'Cupom criado com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Já existe um cupom com este código.' });
    return next(error);
  }
});

router.patch('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  const coupon = parseCoupon(req.body);
  if (coupon.error) return res.status(400).json({ message: coupon.error });
  try {
    const result = await query(
      `UPDATE coupons SET
        code = ?, description = ?, discount_type = ?, discount_value = ?, minimum_order_value = ?, maximum_discount = ?,
        usage_limit = ?, per_user_limit = ?, starts_at = ?, ends_at = ?, is_active = ?
      WHERE id = ?`,
      [coupon.code, coupon.description, coupon.discountType, coupon.discountValue, coupon.minimumOrderValue, coupon.maximumDiscount, coupon.usageLimit, coupon.perUserLimit, coupon.startsAt, coupon.endsAt, coupon.isActive, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Cupom não encontrado.' });
    await auditEvent(req, 'ADMIN_COUPON_UPDATED', { metadata: { couponId: Number(req.params.id), code: coupon.code, isActive: coupon.isActive } });
    return res.json({ message: 'Cupom atualizado com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Já existe um cupom com este código.' });
    return next(error);
  }
});

export default router;
