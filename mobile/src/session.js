import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_KEY = 'praja.session.v1';

function getWebStorage() {
  if (Platform.OS !== 'web' || typeof globalThis.sessionStorage === 'undefined') return null;
  return globalThis.sessionStorage;
}

export async function loadStoredSession() {
  try {
    const webStorage = getWebStorage();
    const value = webStorage
      ? webStorage.getItem(SESSION_KEY)
      : await SecureStore.getItemAsync(SESSION_KEY);

    if (!value) return null;
    const session = JSON.parse(value);
    if (!session?.token || !session?.user?.id || !session?.user?.role) return null;
    return session;
  } catch {
    await clearStoredSession();
    return null;
  }
}

export async function saveStoredSession(session) {
  if (!session?.token || !session?.user?.id || !session?.user?.role) {
    throw new Error('Sessão inválida recebida da API.');
  }

  const value = JSON.stringify({ token: session.token, user: session.user });
  const webStorage = getWebStorage();

  if (webStorage) {
    webStorage.setItem(SESSION_KEY, value);
    return;
  }

  await SecureStore.setItemAsync(SESSION_KEY, value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY
  });
}

export async function clearStoredSession() {
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.removeItem(SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
