/* eslint-disable @typescript-eslint/no-explicit-any -- loosely-typed Prisma/Express mocks in tests */
import { describe, expect, it } from 'vitest';
import {
  isSurveyPasswordProtected,
  prepareSurveySettingsForStorage,
  sanitizeSurveyForClient,
  settingsNeedLegacyPasswordUpgrade,
  verifyPublicFormPassword,
} from '../src/lib/public-form-access.js';

describe('public form password helpers', () => {
  it('hashes plaintext passwords on write and never retains plaintext', async () => {
    const prepared = await prepareSurveySettingsForStorage(undefined, {
      access: {
        passwordProtection: {
          enabled: true,
          password: 'GatePass1',
        },
      },
    }) as Record<string, any>;

    const protection = prepared.access.passwordProtection;
    expect(protection.password).toBeUndefined();
    expect(protection.hasPassword).toBeUndefined();
    expect(typeof protection.passwordHash).toBe('string');
    expect(protection.passwordHash.startsWith('$2')).toBe(true);
  });

  it('preserves an existing bcrypt hash when the owner does not re-enter a password', async () => {
    const existingHash = '$2a$10$abcdefghijklmnopqrstuv';
    const prepared = await prepareSurveySettingsForStorage(
      {
        access: {
          passwordProtection: {
            enabled: true,
            passwordHash: existingHash,
          },
        },
      },
      {
        access: {
          passwordProtection: {
            enabled: true,
            password: '',
            hasPassword: true,
          },
        },
      },
    ) as Record<string, any>;

    expect(prepared.access.passwordProtection.passwordHash).toBe(existingHash);
    expect(prepared.access.passwordProtection.password).toBeUndefined();
  });

  it('upgrades legacy plaintext password fields to bcrypt on save', async () => {
    const prepared = await prepareSurveySettingsForStorage(
      {
        access: {
          passwordProtection: {
            enabled: true,
            password: 'LegacyPass1',
          },
        },
      },
      {
        access: {
          passwordProtection: {
            enabled: true,
            hasPassword: true,
          },
        },
      },
    ) as Record<string, any>;

    expect(prepared.access.passwordProtection.password).toBeUndefined();
    expect(prepared.access.passwordProtection.passwordHash.startsWith('$2')).toBe(true);
    await expect(verifyPublicFormPassword({ settings: prepared }, 'LegacyPass1')).resolves.toBe(true);
  });

  it('verifies bcrypt hashes and legacy plaintext without exposing secrets in sanitize', async () => {
    const hashedSettings = await prepareSurveySettingsForStorage(undefined, {
      access: {
        passwordProtection: {
          enabled: true,
          password: 'SecurePass9',
        },
      },
    });

    expect(isSurveyPasswordProtected({ settings: hashedSettings })).toBe(true);
    await expect(verifyPublicFormPassword({ settings: hashedSettings }, 'SecurePass9')).resolves.toBe(true);
    await expect(verifyPublicFormPassword({ settings: hashedSettings }, 'wrong')).resolves.toBe(false);

    const legacy = {
      access: {
        passwordProtection: {
          enabled: true,
          password: 'LegacyOnly1',
        },
      },
    };
    expect(isSurveyPasswordProtected({ settings: legacy })).toBe(true);
    expect(settingsNeedLegacyPasswordUpgrade(legacy)).toBe(true);
    await expect(verifyPublicFormPassword({ settings: legacy }, 'LegacyOnly1')).resolves.toBe(true);

    const sanitized = sanitizeSurveyForClient({
      id: 's1',
      questions: [{ id: 'q1' }],
      settings: legacy,
    }, { locked: true });

    expect(sanitized.questions).toEqual([]);
    expect(sanitized.publicAccessState).toEqual({ passwordRequired: true });
    expect((sanitized.settings as any).access.passwordProtection.password).toBeUndefined();
    expect((sanitized.settings as any).access.passwordProtection.passwordHash).toBeUndefined();
    expect((sanitized.settings as any).access.passwordProtection.hasPassword).toBe(true);
  });
});
