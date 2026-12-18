import crypto from 'crypto';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { config } from '../config.js';

const BACKUP_CODE_COUNT = 10;

const getEncryptionKey = () => {
  const secret = config.jwtSecret || 'development-only-insecure-key';
  return crypto.createHash('sha256').update(`osb-2fa:${secret}`).digest();
};

export const encryptSecret = (plain: string): string => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
};

export const decryptSecret = (payload: string): string => {
  const [version, ivPart, tagPart, dataPart] = payload.split(':');
  if (version !== 'v1' || !ivPart || !tagPart || !dataPart) {
    throw new Error('Invalid encrypted secret payload');
  }

  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivPart, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataPart, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
};

export const createTotpSecret = (email: string) => {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: 'Open Survey Builder',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  });

  return {
    secret: secret.base32,
    otpauthUrl: totp.toString(),
  };
};

export const verifyTotpCode = (secretBase32: string, token: string): boolean => {
  const totp = new OTPAuth.TOTP({
    issuer: 'Open Survey Builder',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });

  const delta = totp.validate({ token: token.trim(), window: 1 });
  return delta !== null;
};

export const createQrCodeDataUrl = async (otpauthUrl: string) => (
  QRCode.toDataURL(otpauthUrl, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 220,
  })
);

export const generateBackupCodes = () => {
  const codes: string[] = [];
  for (let i = 0; i < BACKUP_CODE_COUNT; i += 1) {
    codes.push(crypto.randomBytes(5).toString('hex'));
  }
  return codes;
};

export const hashBackupCode = (code: string) => (
  crypto.createHash('sha256').update(code.trim().toLowerCase()).digest('hex')
);

export const serializeBackupHashes = (hashes: string[]) => JSON.stringify(hashes);

export const parseBackupHashes = (value?: string | null): string[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export const consumeBackupCode = (
  storedHashesJson: string | null | undefined,
  code: string,
): { matched: boolean; remainingHashesJson: string } => {
  const hashes = parseBackupHashes(storedHashesJson);
  const candidate = hashBackupCode(code);
  const index = hashes.indexOf(candidate);
  if (index === -1) {
    return { matched: false, remainingHashesJson: serializeBackupHashes(hashes) };
  }
  const remaining = [...hashes.slice(0, index), ...hashes.slice(index + 1)];
  return { matched: true, remainingHashesJson: serializeBackupHashes(remaining) };
};
