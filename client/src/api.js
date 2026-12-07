import { createRequestId, messageWithRequestReference } from './utils/requestId.js';

const fallbackHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const fallbackProtocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
export const API_URL = import.meta.env.VITE_API_URL || `${fallbackProtocol}//${fallbackHost}:3333/api`;

if (typeof window !== 'undefined' && window.location.protocol === 'https:' && !API_URL.startsWith('https://')) {
  throw new Error('A API web deve usar HTTPS quando a aplicação estiver em HTTPS.');
}

export class ApiError extends Error {
  constructor(message, status, cause, details = null, requestId = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.cause = cause;
    this.details = details;
    this.requestId = requestId;
  }
}

export async function api(path, options = {}) {
  const token = sessionStorage.getItem('token');
  const {
    timeoutMs = 15000,
    headers: customHeaders,
    signal: externalSignal,
    ...fetchOptions
  } = options;
  const requestId = customHeaders?.['X-Request-Id'] || customHeaders?.['x-request-id'] || createRequestId();
  const controller = new AbortController();
  const abortFromExternalSignal = () => controller.abort(externalSignal?.reason);
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const hasBody = fetchOptions.body !== undefined && fetchOptions.body !== null;

  if (externalSignal) {
    if (externalSignal.aborted) abortFromExternalSignal();
    else externalSignal.addEventListener('abort', abortFromExternalSignal, { once: true });
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      credentials: 'omit',
      signal: controller.signal,
      headers: {
        ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'X-Request-Id': requestId,
        ...customHeaders
      }
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('A conexão está demorando mais que o esperado. Tente novamente em alguns instantes.', 408, error, null, requestId);
    }

    throw new ApiError('Estamos com dificuldade para acessar o sistema agora. Tente novamente em alguns instantes.', 0, error, null, requestId);
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abortFromExternalSignal);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = response.status === 204
    ? null
    : contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
  const responseRequestId = response.headers.get('x-request-id') || (typeof data === 'object' ? data?.requestId : '') || requestId;

  if (!response.ok) {
    if (response.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.dispatchEvent(new Event('auth:expired'));
    }
    const message = typeof data === 'object' ? data?.message : data;
    throw new ApiError(messageWithRequestReference(message, response.status, responseRequestId), response.status, null, typeof data === 'object' ? data : null, responseRequestId);
  }

  return data;
}
