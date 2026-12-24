import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const passwordInputPath = path.resolve(__dirname, '../src/components/ui/password-input.tsx');
const emailAuthPath = path.resolve(__dirname, '../src/components/auth/EmailAuthForm.tsx');
const resetPasswordPath = path.resolve(__dirname, '../src/features/auth/pages/ResetPassword.tsx');

describe('password visibility wiring', () => {
  it('implements an accessible show/hide toggle', () => {
    const source = readFileSync(passwordInputPath, 'utf8');
    expect(source).toContain('Eye');
    expect(source).toContain('EyeOff');
    expect(source).toContain("type={visible ? 'text' : 'password'}");
    expect(source).toContain('aria-label={visible ? toggleLabelHide : toggleLabelShow}');
  });

  it('uses PasswordInput on login and reset forms', () => {
    const emailAuth = readFileSync(emailAuthPath, 'utf8');
    const resetPassword = readFileSync(resetPasswordPath, 'utf8');

    expect(emailAuth).toContain('PasswordInput');
    expect(emailAuth).not.toMatch(/id="password"\s*\n\s*type="password"/);
    expect(resetPassword).toContain('PasswordInput');
  });

  it('sets autocomplete on the sign-in email and password fields', () => {
    const emailAuth = readFileSync(emailAuthPath, 'utf8');
    expect(emailAuth).toContain('autoComplete="username"');
    expect(emailAuth).toContain("autoComplete={isSignUp ? 'new-password' : 'current-password'}");
  });
});
