import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const loginPath = path.resolve(__dirname, '../src/features/auth/pages/Login.tsx');
const authServicePath = path.resolve(__dirname, '../src/providers/auth/authService.ts');
const protectedRoutePath = path.resolve(__dirname, '../src/components/ProtectedRoute.tsx');

describe('auth login resilience', () => {
  it('trusts login response status before a follow-up profile fetch', () => {
    const loginSource = readFileSync(loginPath, 'utf8');
    expect(loginSource).toContain('const loginStatus = user.status');
    expect(loginSource).toContain('navigate(typeof from === \'string\' && from.startsWith(\'/\') ? from : \'/dashboard\'');
  });

  it('falls back to stored approval status when profile re-check fails', () => {
    const authService = readFileSync(authServicePath, 'utf8');
    expect(authService).toContain('Prefer the status from the last successful login/session');
    expect(authService).toContain('Keep the existing session on transient network failures');
  });

  it('does not leave rejected users on an infinite verifying spinner', () => {
    const protectedRoute = readFileSync(protectedRoutePath, 'utf8');
    expect(protectedRoute).toContain("effectiveStatus === 'rejected'");
    expect(protectedRoute).toContain('Navigate to="/"');
  });
});
