export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeText(value, maxLength = 255) {
  return String(value || '').trim().slice(0, maxLength);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  const errors = [];

  if (value.length < 8) errors.push('ter pelo menos 8 caracteres');
  if (!/[a-z]/.test(value)) errors.push('ter uma letra minúscula');
  if (!/[A-Z]/.test(value)) errors.push('ter uma letra maiúscula');
  if (!/[0-9]/.test(value)) errors.push('ter um número');

  return {
    valid: errors.length === 0,
    message: errors.length
      ? `A senha deve ${errors.join(', ')}.`
      : ''
  };
}
