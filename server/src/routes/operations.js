import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditEvent } from '../services/audit.js';
import { createNotification, notifyAdmins } from '../services/notifications.js';
import { checkScheduleAvailability, lockProviderSchedule } from '../services/scheduling.js';
import { normalizeText } from '../services/validation.js';

const router = Router();
router.use(authenticate);

function requestAccessSql(user) {
  if (user.role === 'ADMIN') return { clause: '', params: [] };
  const field = user.role === 'CLIENTE' ? 'sr.client_id' : 'sr.provider_id';
  return { clause: `AND ${field} = ?`, params: [user.id] };
}

router.get('/center', async (req, res, next) => {
  try {
    const access = requestAccessSql(req.user);
    const rows = await query(
      `SELECT sr.id, sr.client_id, sr.provider_id, sr.status, sr.scheduled_at, sr.address,
        sr.total_amount, sr.created_at, s.title AS service_title, s.duration_minutes,
        p.status AS payment_status,
        client.name AS client_name, provider.name AS provider_name,
        rr.id AS reschedule_id, rr.proposed_by, rr.proposed_at, rr.reason AS reschedule_reason, rr.status AS reschedule_status,
        d.id AS dispute_id, d.category AS dispute_category, d.status AS dispute_status,
        d.description AS dispute_description, d.resolution AS dispute_resolution
      FROM service_requests sr
      JOIN services s ON s.id = sr.service_id
      JOIN users client ON client.id = sr.client_id
      JOIN users provider ON provider.id = sr.provider_id
      LEFT JOIN payments p ON p.request_id = sr.id
      LEFT JOIN request_reschedules rr ON rr.id = (
        SELECT rr2.id FROM request_reschedules rr2 WHERE rr2.request_id = sr.id ORDER BY rr2.created_at DESC LIMIT 1
      )
      LEFT JOIN service_disputes d ON d.id = (
        SELECT d2.id FROM service_disputes d2 WHERE d2.request_id = sr.id ORDER BY d2.created_at DESC LIMIT 1
      )
      WHERE 1 = 1 ${access.clause}
      ORDER BY COALESCE(sr.scheduled_at, sr.created_at) DESC`,
      access.params
    );
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/requests/:id/reschedules', authorize('CLIENTE', 'PRESTADOR'), async (req, res, next) => {
  const proposedAt = req.body.scheduledAt;
  const reason = normalizeText(req.body.reason, 500);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const ownerField = req.user.role === 'CLIENTE' ? 'sr.client_id' : 'sr.provider_id';
    const [owners] = await connection.execute(
      `SELECT sr.provider_id FROM service_requests sr WHERE sr.id = ? AND ${ownerField} = ? LIMIT 1`,
      [req.params.id, req.user.id]
    );
    if (!owners[0]) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }
    if (!await lockProviderSchedule(connection, owners[0].provider_id)) {
      await connection.rollback();
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }
    const [rows] = await connection.execute(
      `SELECT sr.id, sr.client_id, sr.provider_id, sr.status, s.duration_minutes, s.title AS service_title
      FROM service_requests sr JOIN services s ON s.id = sr.service_id
      WHERE sr.id = ? AND ${ownerField} = ? LIMIT 1 FOR UPDATE`,
      [req.params.id, req.user.id]
    );
    const request = rows[0];
    if (!request) {
      await connection.rollback();
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }
    if (!['SOLICITADO', 'ACEITO'].includes(request.status)) {
      await connection.rollback();
      return res.status(409).json({ message: 'Este atendimento não pode mais ser reagendado.' });
    }
    const schedule = await checkScheduleAvailability(connection, {
      providerId: request.provider_id,
      scheduledAt: proposedAt,
      durationMinutes: request.duration_minutes,
      excludeRequestId: request.id
    });
    if (!schedule.ok) {
      await connection.rollback();
      return res.status(409).json({ message: schedule.message });
    }
    await connection.execute(
      "UPDATE request_reschedules SET status = 'CANCELADO', responded_at = NOW() WHERE request_id = ? AND status = 'PENDENTE'",
      [request.id]
    );
    const [result] = await connection.execute(
      `INSERT INTO request_reschedules (request_id, proposed_by, proposed_at, reason)
      VALUES (?, ?, ?, ?)`,
      [request.id, req.user.id, proposedAt, reason || null]
    );
    await connection.commit();
    const recipientId = req.user.id === request.client_id ? request.provider_id : request.client_id;
    await createNotification({
      userId: recipientId,
      title: 'Novo reagendamento',
      message: `${req.user.name} sugeriu um novo horário para ${request.service_title}.`,
      type: 'WARNING',
      actionView: 'service-center'
    });
    await auditEvent(req, 'REQUEST_RESCHEDULE_PROPOSED', { metadata: { requestId: request.id, rescheduleId: result.insertId } });
    return res.status(201).json({ id: result.insertId, message: 'Novo horário enviado para aprovação.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/reschedules/:id', authorize('CLIENTE', 'PRESTADOR', 'ADMIN'), async (req, res, next) => {
  const status = String(req.body.status || '').toUpperCase();
  if (!['ACEITO', 'RECUSADO'].includes(status)) return res.status(400).json({ message: 'Resposta de reagendamento inválida.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const access = req.user.role === 'ADMIN'
      ? { clause: '', params: [] }
      : { clause: 'AND (sr.client_id = ? OR sr.provider_id = ?)', params: [req.user.id, req.user.id] };
    const [owners] = await connection.execute(
      `SELECT sr.provider_id
      FROM request_reschedules rr JOIN service_requests sr ON sr.id = rr.request_id
      WHERE rr.id = ? ${access.clause} LIMIT 1`,
      [req.params.id, ...access.params]
    );
    if (!owners[0]) {
      await connection.rollback();
      return res.status(404).json({ message: 'Proposta de reagendamento não encontrada.' });
    }
    if (!await lockProviderSchedule(connection, owners[0].provider_id)) {
      await connection.rollback();
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }
    const [rows] = await connection.execute(
      `SELECT rr.*, sr.client_id, sr.provider_id, sr.status AS request_status, s.duration_minutes, s.title AS service_title
      FROM request_reschedules rr
      JOIN service_requests sr ON sr.id = rr.request_id
      JOIN services s ON s.id = sr.service_id
      WHERE rr.id = ? LIMIT 1 FOR UPDATE`,
      [req.params.id]
    );
    const proposal = rows[0];
    if (!proposal) {
      await connection.rollback();
      return res.status(404).json({ message: 'Proposta de reagendamento não encontrada.' });
    }
    const participant = [proposal.client_id, proposal.provider_id].includes(req.user.id);
    if (req.user.role !== 'ADMIN' && (!participant || proposal.proposed_by === req.user.id)) {
      await connection.rollback();
      return res.status(403).json({ message: 'Somente a outra parte pode responder ao reagendamento.' });
    }
    if (proposal.status !== 'PENDENTE') {
      await connection.rollback();
      return res.status(409).json({ message: 'Esta proposta já foi respondida.' });
    }
    if (status === 'ACEITO') {
      const schedule = await checkScheduleAvailability(connection, {
        providerId: proposal.provider_id,
        scheduledAt: proposal.proposed_at,
        durationMinutes: proposal.duration_minutes,
        excludeRequestId: proposal.request_id
      });
      if (!schedule.ok) {
        await connection.rollback();
        return res.status(409).json({ message: schedule.message });
      }
      await connection.execute('UPDATE service_requests SET scheduled_at = ? WHERE id = ?', [proposal.proposed_at, proposal.request_id]);
    }
    await connection.execute(
      'UPDATE request_reschedules SET status = ?, responded_by = ?, responded_at = NOW() WHERE id = ?',
      [status, req.user.id, proposal.id]
    );
    await connection.commit();
    await createNotification({
      userId: proposal.proposed_by,
      title: status === 'ACEITO' ? 'Reagendamento aprovado' : 'Reagendamento recusado',
      message: `A proposta de horário para ${proposal.service_title} foi ${status === 'ACEITO' ? 'aprovada' : 'recusada'}.`,
      type: status === 'ACEITO' ? 'SUCCESS' : 'WARNING',
      actionView: 'service-center'
    });
    await auditEvent(req, 'REQUEST_RESCHEDULE_RESPONDED', { metadata: { requestId: proposal.request_id, status } });
    return res.json({ message: status === 'ACEITO' ? 'Horário atualizado na agenda.' : 'Proposta de horário recusada.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.post('/requests/:id/disputes', authorize('CLIENTE', 'PRESTADOR'), async (req, res, next) => {
  const category = String(req.body.category || '').toUpperCase();
  const description = normalizeText(req.body.description, 1500);
  const categories = ['PAGAMENTO', 'QUALIDADE', 'ATRASO', 'CANCELAMENTO', 'CONDUTA', 'OUTRO'];
  if (!categories.includes(category) || description.length < 20) {
    return res.status(400).json({ message: 'Escolha uma categoria e descreva o problema com pelo menos 20 caracteres.' });
  }
  try {
    const ownerField = req.user.role === 'CLIENTE' ? 'client_id' : 'provider_id';
    const rows = await query(`SELECT id, status FROM service_requests WHERE id = ? AND ${ownerField} = ? LIMIT 1`, [req.params.id, req.user.id]);
    if (!rows[0]) return res.status(404).json({ message: 'Solicitação não encontrada.' });
    const open = await query("SELECT id FROM service_disputes WHERE request_id = ? AND status IN ('ABERTA', 'EM_ANALISE') LIMIT 1", [req.params.id]);
    if (open[0]) return res.status(409).json({ message: 'Já existe uma contestação aberta para este atendimento.' });
    const result = await query(
      `INSERT INTO service_disputes (request_id, opened_by, category, description)
      VALUES (?, ?, ?, ?)`,
      [req.params.id, req.user.id, category, description]
    );
    await notifyAdmins({ title: 'Nova contestação', message: `A solicitação #${req.params.id} precisa de análise.`, type: 'DANGER', actionView: 'service-center' });
    await auditEvent(req, 'SERVICE_DISPUTE_OPENED', { severity: 'WARN', metadata: { requestId: Number(req.params.id), disputeId: result.insertId } });
    return res.status(201).json({ id: result.insertId, message: 'Contestação aberta. A equipe administrativa foi notificada.' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/disputes/:id', authorize('ADMIN'), async (req, res, next) => {
  const status = String(req.body.status || '').toUpperCase();
  const resolution = normalizeText(req.body.resolution, 1500);
  if (!['EM_ANALISE', 'RESOLVIDA', 'ENCERRADA'].includes(status)) return res.status(400).json({ message: 'Status de contestação inválido.' });
  if (['RESOLVIDA', 'ENCERRADA'].includes(status) && resolution.length < 10) return res.status(400).json({ message: 'Informe a resolução adotada.' });
  try {
    const rows = await query(
      `SELECT d.id, d.request_id, sr.client_id, sr.provider_id
      FROM service_disputes d JOIN service_requests sr ON sr.id = d.request_id WHERE d.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ message: 'Contestação não encontrada.' });
    await query(
      `UPDATE service_disputes SET status = ?, resolution = ?, resolved_by = ?, resolved_at = ? WHERE id = ?`,
      [status, resolution || null, req.user.id, ['RESOLVIDA', 'ENCERRADA'].includes(status) ? new Date() : null, req.params.id]
    );
    await Promise.all([rows[0].client_id, rows[0].provider_id].map((userId) => createNotification({
      userId,
      title: 'Contestação atualizada',
      message: `A contestação da solicitação #${rows[0].request_id} está ${status.toLowerCase().replace('_', ' ')}.`,
      type: status === 'RESOLVIDA' ? 'SUCCESS' : 'INFO',
      actionView: 'service-center'
    })));
    await auditEvent(req, 'SERVICE_DISPUTE_UPDATED', { severity: 'WARN', metadata: { disputeId: Number(req.params.id), status } });
    return res.json({ message: 'Contestação atualizada.' });
  } catch (error) {
    return next(error);
  }
});

export default router;
