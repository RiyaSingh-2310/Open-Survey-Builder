const STORAGE_KEY = 'osb-device-token';

const readCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

const writeCookie = (name: string, value: string) => {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
};

/**
 * Persistent, privacy-conscious device token. This is a random identifier stored in
 * the browser; it is not a fingerprint and cannot prove a unique person.
 */
export const getOrCreateDeviceToken = (): string => {
  if (typeof window === 'undefined') {
    return '';
  }

  const existing = window.localStorage.getItem(STORAGE_KEY) || readCookie(STORAGE_KEY);
  if (existing && existing.length >= 16) {
    window.localStorage.setItem(STORAGE_KEY, existing);
    writeCookie(STORAGE_KEY, existing);
    return existing;
  }

  const token = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(STORAGE_KEY, token);
  writeCookie(STORAGE_KEY, token);
  return token;
};
