import { Router } from 'express';
import { query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateCategoryInput } from '../services/category-validation.js';
import { auditEvent } from '../services/audit.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const categories = await query('SELECT id, name, description, service_fee_rate FROM service_categories ORDER BY name');
    return res.json(categories);
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const validation = validateCategoryInput(req.body);
    if (validation.error) return res.status(400).json({ message: validation.error });
    const { name, description, serviceFeeRate } = validation.value;

    const result = await query(
      'INSERT INTO service_categories (name, description, service_fee_rate) VALUES (?, ?, ?)',
      [name, description, serviceFeeRate]
    );

    await auditEvent(req, 'ADMIN_CATEGORY_CREATED', {
      metadata: { categoryId: result.insertId, name, serviceFeeRate }
    });

    return res.status(201).json({ id: result.insertId, message: 'Categoria criada com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Já existe uma categoria com este nome.' });
    }
    return next(error);
  }
});

router.patch('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const validation = validateCategoryInput(req.body, { partial: true });
    if (validation.error) return res.status(400).json({ message: validation.error });
    const updates = [];
    const params = [];

    if (validation.value.name !== undefined) {
      updates.push('name = ?');
      params.push(validation.value.name);
    }

    if (validation.value.description !== undefined) {
      updates.push('description = ?');
      params.push(validation.value.description);
    }

    if (validation.value.serviceFeeRate !== undefined) {
      updates.push('service_fee_rate = ?');
      params.push(validation.value.serviceFeeRate);
    }

    params.push(req.params.id);

    const result = await query(
      `UPDATE service_categories SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Categoria não encontrada.' });
    }

    await auditEvent(req, 'ADMIN_CATEGORY_UPDATED', {
      metadata: {
        categoryId: Number(req.params.id),
        changedFields: Object.keys(validation.value),
        serviceFeeRate: validation.value.serviceFeeRate
      }
    });

    return res.json({ message: 'Categoria atualizada com sucesso.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Já existe uma categoria com este nome.' });
    }
    return next(error);
  }
});

export default router;
