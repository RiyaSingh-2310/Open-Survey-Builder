import { describe, expect, it } from 'vitest';
import { describeAuthError } from '@/providers/auth/authErrors';
import { resolvePostLoginPath, sanitizeRedirectTarget } from '@/features/auth/lib/post-login';

const apiError = (message: string, extra: { status?: number; code?: string } = {}) => Object.assign(new Error(message), extra);

describe('describeAuthError', () => {
  it('maps API codes to accurate messages', () => {
    expect(describeAuthError(apiError('x', { status: 400, code: 'INVALID_CREDENTIALS' })).message).toBe('Incorrect email or password.');
    expect(describeAuthError(apiError('x', { status: 403, code: 'ACCOUNT_PENDING' })).kind).toBe('pending');
    expect(describeAuthError(apiError('x', { status: 403, code: 'ACCOUNT_REJECTED' })).kind).toBe('rejected');
    expect(describeAuthError(apiError('x', { status: 400, code: 'EMAIL_IN_USE' }), 'signup').kind).toBe('email-in-use');
    expect(describeAuthError(apiError('x', { status: 401, code: 'TOKEN_EXPIRED' })).kind).toBe('expired');
  });

  it('keeps network, throttling and server failures distinct from bad credentials', () => {
    expect(describeAuthError(new Error('Unable to reach the API server. Check your network')).kind).toBe('network');
    expect(describeAuthError(apiError('Too many login attempts', { status: 429 })).kind).toBe('rate-limited');
    const server = describeAuthError(apiError('boom', { status: 500 }));
    expect(server.kind).toBe('other');
    expect(server.message).not.toMatch(/credentials|password/i);
  });

  it('falls back to the server message and recognises the legacy invalid-credentials text', () => {
    expect(describeAuthError(apiError('Invalid credentials', { status: 400 })).kind).toBe('invalid-credentials');
    expect(describeAuthError(apiError('Weak password', { status: 400 }), 'signup').message).toBe('Weak password');
  });
});

describe('post-login redirects', () => {
  it('sends admins to /admin and everyone else to /dashboard by default', () => {
    expect(resolvePostLoginPath({ role: 'admin' }, undefined)).toBe('/admin');
    expect(resolvePostLoginPath({ role: 'admin' }, '/dashboard')).toBe('/admin');
    expect(resolvePostLoginPath({ role: 'user' }, undefined)).toBe('/dashboard');
  });

  it('never sends a non-admin to the admin panel', () => {
    expect(resolvePostLoginPath({ role: 'user' }, '/admin')).toBe('/dashboard');
  });

  it('honours an allowed remembered page', () => {
    expect(resolvePostLoginPath({ role: 'user' }, '/survey/abc?tab=answers')).toBe('/survey/abc?tab=answers');
    expect(resolvePostLoginPath({ role: 'admin' }, '/profile')).toBe('/profile');
  });

  it('rejects unsafe and self-referential targets', () => {
    expect(sanitizeRedirectTarget('//evil.example')).toBeNull();
    expect(sanitizeRedirectTarget('https://evil.example')).toBeNull();
    expect(sanitizeRedirectTarget('/\\evil')).toBeNull();
    expect(sanitizeRedirectTarget('/login')).toBeNull();
    expect(sanitizeRedirectTarget('/pending')).toBeNull();
    expect(sanitizeRedirectTarget(42)).toBeNull();
    expect(resolvePostLoginPath({ role: 'user' }, '/login?x=1')).toBe('/dashboard');
  });
});
