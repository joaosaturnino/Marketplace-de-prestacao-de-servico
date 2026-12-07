import { Platform } from 'react-native';
import { createRequestId, messageWithRequestReference } from './requestId.mjs';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const API_URL = configuredApiUrl || (__DEV__ ? `http://${localHost}:3333/api` : '');

if (!API_URL) {
  throw new Error('EXPO_PUBLIC_API_URL deve apontar para uma API HTTPS em produção.');
}

if (!__DEV__ && !API_URL.startsWith('https://')) {
  throw new Error('A API móvel deve usar HTTPS fora do modo de desenvolvimento.');
}

export class ApiError extends Error {
  constructor(message, status, details = null, requestId = '') {
    super(message);
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

export async function api(path, token, options = {}) {
  const { body, headers, onUnauthorized, timeoutMs = 15000, ...fetchOptions } = options;
  const requestId = headers?.['X-Request-Id'] || headers?.['x-request-id'] || createRequestId();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: fetchOptions.method || 'GET',
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'X-Request-Id': requestId,
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('A conexão está demorando mais que o esperado. Tente novamente em alguns instantes.', 408, null, requestId);
    }
    throw new ApiError('Estamos com dificuldade para acessar o sistema agora. Tente novamente em alguns instantes.', 0, null, requestId);
  } finally {
    clearTimeout(timeout);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = response.status === 204
    ? null
    : contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);
  const responseRequestId = response.headers.get('x-request-id') || (typeof data === 'object' ? data?.requestId : '') || requestId;

  if (!response.ok) {
    if (response.status === 401) onUnauthorized?.();
    const message = typeof data === 'object' ? data?.message : data;
    throw new ApiError(messageWithRequestReference(message, response.status, responseRequestId), response.status, typeof data === 'object' ? data : null, responseRequestId);
  }

  return data;
}

export { API_URL };
