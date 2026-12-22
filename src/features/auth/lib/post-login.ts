import type { User } from '@/providers/auth/types';

const AUTH_PAGES = ['/login', '/pending', '/reset-password'];

/** A redirect target is only honoured if it is an in-app path (never `//host` or an absolute URL). */
export const sanitizeRedirectTarget = (value: unknown): string | null => {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  const path = value.split(/[?#]/)[0];
  if (AUTH_PAGES.includes(path)) return null;
  return value;
};

/**
 * Where a freshly signed-in user should land. Admins land on the `/dashboard` overview (user management is at `/admin`), like everyone else.
 * A remembered target is used only when this user may open it (a non-admin sent from `/admin` goes
 * to the dashboard instead of an "Access Denied" page).
 */
export const resolvePostLoginPath = (user: Pick<User, 'role'>, requested: unknown): string => {
  const isAdmin = user.role === 'admin';
  const target = sanitizeRedirectTarget(requested);
  if (isAdmin) {
    if (!target || target === '/') return '/dashboard';
    return target;
  }
  if (!target || target === '/' || target.startsWith('/admin')) return '/dashboard';
  return target;
};
