import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';
import { getRequestIp, getUserAgent } from './audit.js';

export const SESSION_COOKIE = 'praja_session';

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/api'
  });
}

export async function createSessionToken(req, user) {
  const sessionId = crypto.randomUUID();
  await query(
    `INSERT INTO user_sessions (id, user_id, ip_address, user_agent, expires_at)
    VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
    [sessionId, user.id, getRequestIp(req), getUserAgent(req)]
  );

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, sid: sessionId },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  return { token, sessionId };
}

export async function touchSession(sessionId, runQuery = query) {
  if (!sessionId) return true;
  const result = await runQuery(
    `UPDATE user_sessions
    SET last_seen_at = NOW()
    WHERE id = ? AND revoked_at IS NULL AND expires_at > NOW()`,
    [sessionId]
  );
  if (result.affectedRows > 0) return true;

  const activeSessions = await runQuery(
    `SELECT id FROM user_sessions
    WHERE id = ? AND revoked_at IS NULL AND expires_at > NOW()
    LIMIT 1`,
    [sessionId]
  );
  return activeSessions.length > 0;
}

export async function revokeSession(userId, sessionId) {
  const result = await query(
    `UPDATE user_sessions
    SET revoked_at = COALESCE(revoked_at, NOW())
    WHERE id = ? AND user_id = ?`,
    [sessionId, userId]
  );
  return result.affectedRows > 0;
}

export async function revokeOtherSessions(userId, currentSessionId = null) {
  await query(
    `UPDATE user_sessions
    SET revoked_at = COALESCE(revoked_at, NOW())
    WHERE user_id = ? AND revoked_at IS NULL AND (? IS NULL OR id <> ?)`,
    [userId, currentSessionId, currentSessionId]
  );
}
