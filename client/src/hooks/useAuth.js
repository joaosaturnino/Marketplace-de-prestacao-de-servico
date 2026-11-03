import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { defaultViews } from '../config/navigation.jsx';

export function useAuth() {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('user');
      if (!saved) return null;

      const parsed = JSON.parse(saved);
      return parsed?.role && defaultViews[parsed.role] ? parsed : null;
    } catch {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      return null;
    }
  });

  useEffect(() => {
    function handleExpiredSession() {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      setUser(null);
    }
    window.addEventListener('auth:expired', handleExpiredSession);
    return () => window.removeEventListener('auth:expired', handleExpiredSession);
  }, []);

  useEffect(() => {
    if (!user) return;

    api('/security/me').catch(() => {
        // A API já encerra a sessão em respostas 401. Em falhas de rede,
        // mantemos o usuário visível para o modo offline da PWA.
      });
  }, [user?.id]);

  function saveSession(session) {
    if (!session?.token || typeof session.token !== 'string' || !session?.user?.role || !defaultViews[session.user.role]) {
      throw new Error('Sessão inválida recebida da API.');
    }

    sessionStorage.setItem('token', session.token);
    sessionStorage.setItem('user', JSON.stringify(session.user));
    setUser(session.user);
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // A limpeza local continua válida quando a API estiver indisponível.
    } finally {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      setUser(null);
    }
  }

  return { user, saveSession, logout };
}
