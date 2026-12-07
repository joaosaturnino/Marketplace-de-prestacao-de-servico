function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function looksLikePlaceholder(value) {
  return /change|changeme|troque|example|exemplo|dev-secret|localhost/i.test(String(value || ''));
}

export function validateRuntimeConfig(config) {
  const errors = [];

  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65_535) {
    errors.push('PORT deve ser um número inteiro entre 1 e 65535.');
  }
  if (!Number.isInteger(config.dbPoolSize) || config.dbPoolSize < 1 || config.dbPoolSize > 100) {
    errors.push('DB_POOL_SIZE deve ser um número inteiro entre 1 e 100.');
  }
  if (!Number.isInteger(config.dbConnectTimeoutMs) || config.dbConnectTimeoutMs < 1_000 || config.dbConnectTimeoutMs > 120_000) {
    errors.push('DB_CONNECT_TIMEOUT_MS deve ser um número inteiro entre 1000 e 120000.');
  }
  if (!Number.isFinite(config.paymentReconciliationIntervalMs) || (config.paymentReconciliationIntervalMs !== 0 && config.paymentReconciliationIntervalMs < 60_000)) {
    errors.push('PAYMENT_RECONCILIATION_INTERVAL_MS deve ser 0 ou pelo menos 60000.');
  }

  if (config.isProduction) {
    if (!config.dbTlsEnabled) {
      errors.push('DB_SSL deve ser true em produção para proteger dados em trânsito.');
    }
    if (Buffer.byteLength(String(config.jwtSecret || ''), 'utf8') < 32 || looksLikePlaceholder(config.jwtSecret)) {
      errors.push('JWT_SECRET deve ter pelo menos 32 bytes e não pode ser um valor de exemplo.');
    }
    if (Buffer.byteLength(String(config.metricsToken || ''), 'utf8') < 32 || looksLikePlaceholder(config.metricsToken)) {
      errors.push('METRICS_TOKEN deve ter pelo menos 32 bytes e não pode ser um valor de exemplo.');
    }
    if (!config.clientUrls.length || config.clientUrls.some((url) => !isHttpsUrl(url))) {
      errors.push('CLIENT_URLS deve conter somente URLs HTTPS em produção.');
    }
    if (!isHttpsUrl(config.publicApiUrl)) {
      errors.push('PUBLIC_API_URL deve ser uma URL HTTPS em produção.');
    }
    if (!isHttpsUrl(config.publicWebUrl)) {
      errors.push('PUBLIC_WEB_URL deve ser uma URL HTTPS em produção.');
    }
  }

  if (errors.length) {
    const error = new Error(`Configuração inválida:\n- ${errors.join('\n- ')}`);
    error.code = 'INVALID_RUNTIME_CONFIG';
    throw error;
  }
}
