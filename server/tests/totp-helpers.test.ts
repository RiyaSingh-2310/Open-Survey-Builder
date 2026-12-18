import { describe, expect, it } from 'vitest';
import * as OTPAuth from 'otpauth';
import {
  consumeBackupCode,
  createTotpSecret,
  decryptSecret,
  encryptSecret,
  generateBackupCodes,
  hashBackupCode,
  serializeBackupHashes,
  verifyTotpCode,
} from '../src/security/totp.js';

describe('totp helpers', () => {
  it('round-trips encrypted secrets', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = encryptSecret(secret);
    expect(encrypted.startsWith('v1:')).toBe(true);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it('verifies generated TOTP codes', () => {
    const { secret } = createTotpSecret('demo@example.com');
    const totp = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });
    expect(verifyTotpCode(secret, totp.generate())).toBe(true);
    expect(verifyTotpCode(secret, '000000')).toBe(false);
  });

  it('consumes backup codes once', () => {
    const codes = generateBackupCodes();
    const hashes = serializeBackupHashes(codes.map(hashBackupCode));
    const first = consumeBackupCode(hashes, codes[0]);
    expect(first.matched).toBe(true);
    const second = consumeBackupCode(first.remainingHashesJson, codes[0]);
    expect(second.matched).toBe(false);
  });
});
