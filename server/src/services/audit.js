import { query } from '../db.js';

export function getRequestIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return String(req.ip || req.socket?.remoteAddress || '').slice(0, 64);
}

export function getUserAgent(req) {
  return String(req.headers['user-agent'] || '').slice(0, 255);
}

export async function auditEvent(req, eventType, options = {}) {
  const {
    userId = req.user?.id || null,
    severity = 'INFO',
    metadata = {}
  } = options;

  try {
    await query(
      `INSERT INTO security_events (user_id, event_type, severity, ip_address, user_agent, metadata)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        eventType,
        severity,
        getRequestIp(req),
        getUserAgent(req),
        JSON.stringify(metadata || {})
      ]
    );
  } catch (error) {
    console.error('Falha ao registrar evento de segurança:', error.message);
  }
}
