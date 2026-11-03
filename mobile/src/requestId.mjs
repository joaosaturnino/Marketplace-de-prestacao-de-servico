export function createRequestId(prefix = 'mobile') {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`.slice(0, 64);
}

export function messageWithRequestReference(message, status, requestId) {
  const normalized = message || 'Erro na requisição.';
  if (Number(status) < 500 || !requestId || normalized.includes(requestId)) return normalized;
  return `${normalized} Referência: ${requestId}.`;
}
