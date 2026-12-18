const DEFAULT_API_URL = '/api';

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

/**
 * Production browsers always use same-origin `/api` so Vercel can proxy to
 * Railway. Client ISP DNS often fails for `*.up.railway.app`, which surfaces
 * as "Unable to reach the API server" when VITE_API_URL points there directly.
 * Local Vite keeps using VITE_API_URL or the `/api` → backend proxy.
 */
export const getApiBaseUrl = () => {
  if (import.meta.env.PROD) {
    return DEFAULT_API_URL;
  }

  const configured = import.meta.env.VITE_API_URL?.trim();
  return trimTrailingSlash(configured || DEFAULT_API_URL);
};

export const getApiOrigin = () => {
  const apiBaseUrl = getApiBaseUrl();

  try {
    return new URL(apiBaseUrl).origin;
  } catch {
    return typeof globalThis.location?.origin === 'string' && globalThis.location.origin.length > 0
      ? globalThis.location.origin
      : '';
  }
};

export const resolveApiEndpoint = (endpoint: string) => {
  if (/^(?:https?:)?\/\//.test(endpoint)) {
    return endpoint;
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (normalizedEndpoint.startsWith('/api/')) {
    const origin = getApiOrigin();
    return `${origin}${normalizedEndpoint}`;
  }

  return `${getApiBaseUrl()}${normalizedEndpoint}`;
};

export const resolveApiUrl = (path: string) => {
  if (!path) {
    return path;
  }

  if (/^(?:https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiOrigin()}${normalizedPath}`;
};
