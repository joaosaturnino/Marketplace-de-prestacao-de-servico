import { Router } from 'express';
import { pool, query } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/tickets', async (req, res, next) => {
  try {
    const params = [];
    const where = req.user.role === 'ADMIN' ? '' : 'WHERE t.user_id = ?';
    if (req.user.role !== 'ADMIN') params.push(req.user.id);

    const rows = await query(
      `SELECT
        t.id,
        t.user_id,
        t.subject,
        t.category,
        t.priority,
        t.status,
        t.last_message_at,
        t.created_at,
        u.name AS user_name,
        u.email AS user_email,
        u.role AS user_role,
        (
          SELECT COUNT(*)
          FROM support_ticket_messages m
          WHERE m.ticket_id = t.id
        ) AS messages_count
      FROM support_tickets t
      JOIN users u ON u.id = t.user_id
      ${where}
      ORDER BY
        FIELD(t.status, 'ABERTO', 'EM_ANALISE', 'RESPONDIDO', 'FECHADO'),
        FIELD(t.priority, 'ALTA', 'MEDIA', 'BAIXA'),
        t.last_message_at DESC`,
      params
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.get('/tickets/:id/messages', async (req, res, next) => {
  try {
    const ticket = await getTicketAccess(req.params.id, req.user);
    if (ticket === null) return res.status(404).json({ message: 'Chamado não encontrado.' });
    if (ticket === false) return res.status(403).json({ message: 'Você não tem acesso a este chamado.' });

    const rows = await query(
      `SELECT
        m.id,
        m.ticket_id,
        m.sender_id,
        m.message,
        m.created_at,
        u.name AS sender_name,
        u.role AS sender_role
      FROM support_ticket_messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.ticket_id = ?
      ORDER BY m.created_at ASC, m.id ASC`,
      [req.params.id]
    );

    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post('/tickets', async (req, res, next) => {
  const subject = String(req.body.subject || '').trim();
  const message = String(req.body.message || '').trim();
  const category = normalizeOption(req.body.category, ['PAGAMENTO', 'ATENDIMENTO', 'PLANO', 'CONTA', 'TECNICO', 'OUTRO'], 'OUTRO');
  const priority = normalizeOption(req.body.priority, ['BAIXA', 'MEDIA', 'ALTA'], 'MEDIA');

  if (subject.length < 4) return res.status(400).json({ message: 'Informe um assunto com pelo menos 4 caracteres.' });
  if (message.length < 4) return res.status(400).json({ message: 'Descreva o chamado com pelo menos 4 caracteres.' });
  if (subject.length > 160) return res.status(400).json({ message: 'O assunto deve ter no máximo 160 caracteres.' });
  if (message.length > 4000) return res.status(400).json({ message: 'A mensagem deve ter no máximo 4000 caracteres.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [ticketResult] = await connection.execute(
      `INSERT INTO support_tickets (user_id, subject, category, priority, status, last_message_at)
      VALUES (?, ?, ?, ?, 'ABERTO', NOW())`,
      [req.user.id, subject, category, priority]
    );
    await connection.execute(
      `INSERT INTO support_ticket_messages (ticket_id, sender_id, message)
      VALUES (?, ?, ?)`,
      [ticketResult.insertId, req.user.id, message]
    );
    await connection.commit();
    return res.status(201).json({ message: 'Chamado aberto com sucesso.', ticketId: ticketResult.insertId });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.post('/tickets/:id/messages', async (req, res, next) => {
  const message = String(req.body.message || '').trim();
  if (message.length < 1) return res.status(400).json({ message: 'Digite uma mensagem.' });
  if (message.length > 4000) return res.status(400).json({ message: 'A mensagem deve ter no máximo 4000 caracteres.' });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const ticket = await getTicketAccess(req.params.id, req.user, connection);
    if (ticket === null) {
      await connection.rollback();
      return res.status(404).json({ message: 'Chamado não encontrado.' });
    }
    if (ticket === false) {
      await connection.rollback();
      return res.status(403).json({ message: 'Você não tem acesso a este chamado.' });
    }
    if (ticket.status === 'FECHADO') {
      await connection.rollback();
      return res.status(409).json({ message: 'Este chamado está fechado.' });
    }

    const nextStatus = req.user.role === 'ADMIN' ? 'RESPONDIDO' : 'ABERTO';
    await connection.execute(
      `INSERT INTO support_ticket_messages (ticket_id, sender_id, message)
      VALUES (?, ?, ?)`,
      [ticket.id, req.user.id, message]
    );
    await connection.execute(
      `UPDATE support_tickets
      SET status = ?, last_message_at = NOW()
      WHERE id = ?`,
      [nextStatus, ticket.id]
    );
    await connection.commit();
    return res.status(201).json({ message: 'Mensagem enviada.' });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
});

router.patch('/tickets/:id/status', async (req, res, next) => {
  const status = normalizeOption(req.body.status, ['ABERTO', 'EM_ANALISE', 'RESPONDIDO', 'FECHADO'], '');
  if (!status) return res.status(400).json({ message: 'Status de chamado invalido.' });

  try {
    const ticket = await getTicketAccess(req.params.id, req.user);
    if (ticket === null) return res.status(404).json({ message: 'Chamado não encontrado.' });
    if (ticket === false) return res.status(403).json({ message: 'Você não tem acesso a este chamado.' });
    if (req.user.role !== 'ADMIN' && status !== 'FECHADO') {
      return res.status(403).json({ message: 'Somente administradores podem alterar este status.' });
    }

    await query('UPDATE support_tickets SET status = ? WHERE id = ?', [status, ticket.id]);
    return res.json({ message: 'Status do chamado atualizado.' });
  } catch (error) {
    return next(error);
  }
});

async function getTicketAccess(ticketId, user, connection = { execute: queryWithExecute }) {
  const [rows] = await connection.execute(
    `SELECT id, user_id, status
    FROM support_tickets
    WHERE id = ?
    LIMIT 1`,
    [ticketId]
  );
  const ticket = rows[0];
  if (!ticket) return null;
  if (user.role === 'ADMIN' || ticket.user_id === user.id) return ticket;
  return false;
}

async function queryWithExecute(sql, params) {
  return [await query(sql, params)];
}

function normalizeOption(value, allowed, fallback) {
  const normalized = String(value || '').trim().toUpperCase();
  return allowed.includes(normalized) ? normalized : fallback;
}

export default router;
