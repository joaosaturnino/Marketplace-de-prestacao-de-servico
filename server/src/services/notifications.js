import { query } from '../db.js';

export async function createNotification({ userId, title, message, type = 'INFO', actionView = null }) {
  if (!userId || !title || !message) return null;

  const result = await query(
    `INSERT INTO notifications (user_id, title, message, type, action_view)
    VALUES (?, ?, ?, ?, ?)`,
    [userId, String(title).slice(0, 140), String(message).slice(0, 255), type, actionView]
  );

  return result.insertId;
}

export async function notifyAdmins({ title, message, type = 'INFO', actionView = null }) {
  const admins = await query("SELECT id FROM users WHERE role = 'ADMIN' AND status = 'ATIVO'");
  await Promise.all(admins.map((admin) => createNotification({ userId: admin.id, title, message, type, actionView })));
}
