import dotenv from 'dotenv';
import path from 'path';
import { createSystemCapabilities } from './capabilities.js';

dotenv.config();

/** Explicit local Vite / app origins merged in non-production when env lists are incomplete. */
const defaultLocalDevOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

/**
 * LEGACY FALLBACK ONLY (F-12). Used in production solely when NO origin is configured
 * (no FRONTEND_URL / ALLOWED_ORIGINS / CORS_ORIGINS), so a pre-existing deployment whose
 * Railway env is incomplete keeps working. As soon as any explicit origin is configured
 * the list is exactly what the operator configured — a staging API therefore never
 * accepts the production frontend origin. Set ALLOWED_ORIGINS explicitly in production
 * and this fallback becomes dead code.
 */
const legacyProductionFallbackOrigins = [
  'https://open-survey-builder.vercel.app',
];
const knownWeakJwtSecrets = new Set([
  'change-me-to-a-long-random-string',
  'your-super-secret-jwt-key-replace-in-production',
  'secret',
]);

/** Normalize an origin entry to `scheme://host[:port]` or null if invalid. */
export const normalizeAllowedOrigin = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    if (url.username || url.password) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
};

const addOriginWithLocalhostVariants = (origins: Set<string>, origin: string) => {
  origins.add(origin);
  if (origin.includes('://localhost')) {
    origins.add(origin.replace('://localhost', '://127.0.0.1'));
  } else if (origin.includes('://127.0.0.1')) {
    origins.add(origin.replace('://127.0.0.1', '://localhost'));
  }
};

/** True for loopback http origins (any port) — used only outside production. */
export const isLoopbackHttpOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:'
      && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  } catch {
    return false;
  }
};

const readRequiredEnv = (env: NodeJS.ProcessEnv, key: 'DATABASE_URL' | 'JWT_SECRET') => {
  const value = env[key]?.trim();

  if (!value) {
    throw new Error(`${key} is required`);
  }

  return value;
};

const validateJwtSecret = (env: NodeJS.ProcessEnv) => {
  const value = readRequiredEnv(env, 'JWT_SECRET');
  const isProduction = env.NODE_ENV === 'production';

  if (
    isProduction
    && (value.length < 32 || knownWeakJwtSecrets.has(value))
  ) {
    throw new Error('JWT_SECRET must be at least 32 characters long and not use a known placeholder in production');
  }

  return value;
};

const parseOriginList = (raw: string | undefined) => (
  (raw ?? '')
    .split(',')
    .map((origin) => normalizeAllowedOrigin(origin))
    .filter((origin): origin is string => Boolean(origin))
);

const parseAllowedOrigins = (env: NodeJS.ProcessEnv) => {
  const isProduction = env.NODE_ENV === 'production';
  // CORS_ORIGINS is an alias; ALLOWED_ORIGINS remains the primary documented name.
  const configuredOrigins = [
    ...parseOriginList(env.CORS_ORIGINS),
    ...parseOriginList(env.ALLOWED_ORIGINS),
  ];

  const origins = new Set<string>();

  if (env.FRONTEND_URL?.trim()) {
    const frontendOrigin = normalizeAllowedOrigin(env.FRONTEND_URL);
    if (frontendOrigin) {
      addOriginWithLocalhostVariants(origins, frontendOrigin);
    }
  }

  configuredOrigins.forEach((origin) => {
    addOriginWithLocalhostVariants(origins, origin);
  });

  // Development: always merge known local Vite ports so an incomplete
  // ALLOWED_ORIGINS list cannot block localhost:5173 / :8080.
  // Production: never add localhost defaults — only explicit approved origins.
  if (!isProduction) {
    defaultLocalDevOrigins.forEach((origin) => {
      addOriginWithLocalhostVariants(origins, origin);
    });
  } else if (origins.size === 0) {
    console.warn(
      '[config] No FRONTEND_URL / ALLOWED_ORIGINS / CORS_ORIGINS configured in production; '
      + 'falling back to the legacy built-in frontend origin. Set ALLOWED_ORIGINS explicitly.',
    );
    legacyProductionFallbackOrigins.forEach((origin) => {
      addOriginWithLocalhostVariants(origins, origin);
    });
  }

  return Array.from(origins);
};

/** Trusted reverse-proxy hops for `req.ip` (0-5, default 1). */
export const parseTrustProxyHops = (raw: string | undefined): number => {
  if (!raw?.trim()) return 1;
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 5 ? parsed : 1;
};

export const createConfig = (env: NodeJS.ProcessEnv = process.env) => ({
  port: env.PORT?.trim() || '3001',
  databaseUrl: readRequiredEnv(env, 'DATABASE_URL'),
  jwtSecret: validateJwtSecret(env),
  frontendUrl: env.FRONTEND_URL?.trim(),
  allowedOrigins: parseAllowedOrigins(env),
  trustProxyHops: parseTrustProxyHops(env.TRUST_PROXY_HOPS),
  // Prefer UPLOADS_DIR; accept UPLOAD_DIR as an alias for hosting/env compatibility.
  uploadsDir:
    env.UPLOADS_DIR?.trim()
    || env.UPLOAD_DIR?.trim()
    || path.join(process.cwd(), 'uploads'),
  capabilities: createSystemCapabilities(env),
  smtp: {
    host: env.SMTP_HOST?.trim() || '',
    port: parseInt(env.SMTP_PORT?.trim() || '587', 10),
    secure: env.SMTP_SECURE === 'true',
    user: env.SMTP_USER?.trim() || '',
    pass: env.SMTP_PASS?.trim() || '',
    from: env.SMTP_FROM?.trim() || 'noreply@localhost',
  },
});

export const config = createConfig();
