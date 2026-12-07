export function isMobileAuthSubmittable({ mode, email, password, loading = false, acceptedLegalTerms = false }) {
  const validEmail = String(email || '').includes('@') && String(email || '').includes('.');
  const normalizedPassword = String(password || '');
  const strongPassword = normalizedPassword.length >= 8
    && /[a-z]/.test(normalizedPassword)
    && /[A-Z]/.test(normalizedPassword)
    && /[0-9]/.test(normalizedPassword);
  const validPassword = mode === 'login' ? normalizedPassword.length >= 8 : strongPassword;
  return validEmail && validPassword && !loading && (mode !== 'register' || acceptedLegalTerms);
}
