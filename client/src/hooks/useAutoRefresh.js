import { useEffect, useRef } from 'react';
import { API_URL } from '../api.js';

export function useAutoRefresh({ enabled, onRefresh, onError, intervalMs = 30_000 }) {
  const callbacks = useRef({ onRefresh, onError });

  useEffect(() => {
    callbacks.current = { onRefresh, onError };
  }, [onError, onRefresh]);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    let inFlight = false;
    let reconnectDelay = 1000;
    let reconnectTimer = null;
    let streamController = null;
    let warned = false;

    const refresh = () => {
      if (!active || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      Promise.resolve()
        .then(() => callbacks.current.onRefresh())
        .catch((error) => {
          if (active) callbacks.current.onError(error);
        })
        .finally(() => {
          inFlight = false;
        });
    };

    const reconnect = () => {
      if (!active) return;
      reconnectTimer = window.setTimeout(connect, reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
    };

    const connect = async () => {
      if (!active) return;
      const token = sessionStorage.getItem('token');
      if (!token) return;

      streamController = new AbortController();
      try {
        const response = await fetch(`${API_URL}/live-updates`, {
          credentials: 'omit',
          headers: { Authorization: `Bearer ${token}` },
          signal: streamController.signal
        });
        if (response.status === 401) {
          active = false;
          window.dispatchEvent(new Event('auth:expired'));
          return;
        }
        if (!response.ok || !response.body?.getReader) {
          throw new Error(`O fluxo de atualizações ao vivo respondeu com HTTP ${response.status}.`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        reconnectDelay = 1000;
        warned = false;
        try {
          while (active) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop() || '';
            for (const frame of frames) {
              if (frame.split(/\r?\n/).some((line) => line === 'event: changed')) refresh();
            }
          }
        } finally {
          reader.releaseLock();
        }
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;
        if (!warned) {
          console.warn('Atualizações ao vivo indisponíveis; a atualização periódica continuará ativa.', error);
          warned = true;
        }
      }
      reconnect();
    };

    connect();
    const interval = window.setInterval(refresh, intervalMs);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.clearTimeout(reconnectTimer);
      streamController?.abort();
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, intervalMs]);
}
