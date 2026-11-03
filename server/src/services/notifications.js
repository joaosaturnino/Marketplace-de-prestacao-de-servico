import { query } from '../db.js';
import { dispatchExternalNotification } from './outbound.js';

export async function createNotification({ userId, title, message, type = 'INFO', actionView = null, category = null }) {
  if (!userId || !title || !message) return null;
  try {
    const result = await query(
      `INSERT INTO notifications (user_id, title, message, type, action_view)
      VALUES (?, ?, ?, ?, ?)`,
      [userId, String(title).slice(0, 140), String(message).slice(0, 255), type, actionView]
    );
    void dispatchExternalNotification({ userId, title, message, actionView, category });
    return result.insertId;
  } catch (error) {
    console.error('Falha ao criar notificação:', error.message);
    return null;
  }
}

export async function notifyAdmins({ title, message, type = 'INFO', actionView = null, category = null }) {
  const admins = await query("SELECT id FROM users WHERE role = 'ADMIN' AND status = 'ATIVO'");
  await Promise.all(admins.map((admin) => createNotification({ userId: admin.id, title, message, type, actionView, category })));
}
