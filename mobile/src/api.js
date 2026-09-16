const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://172.16.0.81:3333/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, token, options = {}) {
  const { body, headers, onUnauthorized, timeoutMs = 15000, ...fetchOptions } = options;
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
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('Tempo de conexao com a API esgotado.', 0);
    }
    throw new ApiError('Nao foi possivel conectar com a API.', 0);
  } finally {
    clearTimeout(timeout);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = response.status === 204
    ? null
    : contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) onUnauthorized?.();
    const message = typeof data === 'object' ? data?.message : data;
    throw new ApiError(message || 'Erro na requisicao.', response.status);
  }

  return data;
}

export { API_URL };
