import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createNotification, notifyAdmins } from '../services/notifications.js';
import { normalizeText } from '../services/validation.js';

const router = Router();

router.use(authenticate);

router.get('/mine', authorize('PRESTADOR'), async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, document_type, document_number, document_url, notes, status, review_note, reviewed_at, created_at, updated_at
      FROM provider_verification_requests
      WHERE provider_id = ?
      ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/mine', authorize('PRESTADOR'), async (req, res, next) => {
  const { documentType = 'OUTRO', documentNumber, documentUrl, notes } = req.body;
  const normalizedType = ['CPF', 'CNPJ', 'MEI', 'OUTRO'].includes(documentType) ? documentType : 'OUTRO';
  const normalizedNumber = normalizeText(documentNumber, 40);

  if (!normalizedNumber) {
    return res.status(400).json({ message: 'Informe o número do documento.' });
  }

  try {
    const pending = await query(
      `SELECT id FROM provider_verification_requests
      WHERE provider_id = ? AND status = 'PENDENTE'
      LIMIT 1`,
      [req.user.id]
    );

    if (pending.length) {
      return res.status(409).json({ message: 'Já existe uma solicitação de verificação pendente.' });
    }

    const result = await query(
      `INSERT INTO provider_verification_requests (provider_id, document_type, document_number, document_url, notes)
      VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, normalizedType, normalizedNumber, normalizeText(documentUrl, 255) || null, normalizeText(notes, 1000) || null]
    );

    await notifyAdmins({
      title: 'Nova verificação de prestador',
      message: `${req.user.name} enviou documentos para análise.`,
      type: 'WARNING',
      actionView: 'verifications'
    });
    await auditEvent(req, 'PROVIDER_VERIFICATION_SUBMITTED', { metadata: { verificationId: result.insertId } });

    return res.status(201).json({ message: 'Solicitação de verificação enviada.', id: result.insertId });
  } catch (error) {
    return next(error);
  }
});

router.get('/admin', authorize('ADMIN'), async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT
        vr.id,
        vr.provider_id,
        vr.document_type,
        vr.document_number,
        vr.document_url,
        vr.notes,
        vr.status,
        vr.review_note,
        vr.reviewed_at,
        vr.created_at,
        u.name AS provider_name,
        u.email AS provider_email,
        pp.phone,
        pp.city,
        pp.state,
        reviewer.name AS reviewer_name
      FROM provider_verification_requests vr
      JOIN users u ON u.id = vr.provider_id
      LEFT JOIN provider_profiles pp ON pp.user_id = vr.provider_id
      LEFT JOIN users reviewer ON reviewer.id = vr.reviewed_by
      ORDER BY
        CASE vr.status WHEN 'PENDENTE' THEN 0 WHEN 'RECUSADO' THEN 1 ELSE 2 END,
        vr.created_at DESC`
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.patch('/admin/:id', authorize('ADMIN'), async (req, res, next) => {
  const { status, reviewNote } = req.body;

  if (!['APROVADO', 'RECUSADO'].includes(status)) {
    return res.status(400).json({ message: 'Status de verificação inválido.' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT id, provider_id, status
      FROM provider_verification_requests
      WHERE id = ?
      LIMIT 1
      FOR UPDATE`,
      [req.params.id]
    );
    const verification = rows[0];

    if (!verification) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }

    await connection.execute(
      `UPDATE provider_verification_requests
      SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = NOW()
      WHERE id = ?`,
      [status, normalizeText(reviewNote, 1000) || null, req.user.id, verification.id]
    );

    await connection.execute(
      `UPDATE provider_profiles
      SET is_verified = ?
      WHERE user_id = ?`,
      [status === 'APROVADO', verification.provider_id]
    );

    await connection.commit();

    await createNotification({
      userId: verification.provider_id,
      title: status === 'APROVADO' ? 'Verificação aprovada' : 'Verificação recusada',
      message: status === 'APROVADO'
        ? 'Seu perfil de prestador foi verificado pela administração.'
        : (normalizeText(reviewNote, 180) || 'Sua verificação foi recusada. Revise os dados e envie novamente.'),
      type: status === 'APROVADO' ? 'SUCCESS' : 'DANGER',
      actionView: 'verification'
    });
    await auditEvent(req, 'ADMIN_PROVIDER_DOCUMENT_VERIFICATION_REVIEWED', {
      userId: verification.provider_id,
      severity: status === 'RECUSADO' ? 'WARN' : 'INFO',
      metadata: { verificationId: verification.id, status }
    });

    return res.json({ message: 'Verificação atualizada.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

export default router;
