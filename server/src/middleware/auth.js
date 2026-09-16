import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';
import { touchSession } from '../services/sessions.js';

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Token de autenticação não informado.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const users = await query(
      `SELECT id, name, email, role, status, locked_until, password_changed_at
      FROM users
      WHERE id = ?
      LIMIT 1`,
      [payload.id]
    );
    const user = users[0];

    if (!user || user.status !== 'ATIVO') {
      return res.status(401).json({ message: 'Sessão expirada ou usuário bloqueado.' });
    }

    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      return res.status(423).json({ message: 'Conta temporariamente bloqueada por segurança.' });
    }

    const issuedAt = Number(payload.iat || 0) * 1000;
    const passwordChangedAt = user.password_changed_at ? new Date(user.password_changed_at).getTime() : 0;
    if (issuedAt && passwordChangedAt && issuedAt < passwordChangedAt - 1000) {
      return res.status(401).json({ message: 'Sessão expirada após alteração de senha.' });
    }

    if (payload.sid) {
      const activeSession = await touchSession(payload.sid);
      if (!activeSession) {
        return res.status(401).json({ message: 'Sessão encerrada ou expirada.' });
      }
    }

    req.user = { id: user.id, name: user.name, email: user.email, role: user.role, sessionId: payload.sid || null };
    return next();
  } catch (error) {
    if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token inválido ou expirado.' });
    }
    return next(error);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Você não tem permissão para esta ação.' });
    }

    return next();
  };
}
