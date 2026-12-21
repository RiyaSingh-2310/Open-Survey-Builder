import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

vi.mock('../src/prisma.js', () => ({
  prisma: {
    $queryRaw: vi.fn(),
    survey: { findMany: vi.fn().mockResolvedValue([]) },
  },
}));

import { app } from '../src/app.js';
import { createConfig, parseTrustProxyHops } from '../src/config.js';
import { auth } from '../src/middleware/auth.js';
import { createRateLimitMiddleware, getRateLimitBucketCount, resetRateLimitBuckets } from '../src/middleware/rate-limit.js';
import { createPublicRateLimits, getPublicRateLimitSettings } from '../src/middleware/public-rate-limits.js';
import { prisma } from '../src/prisma.js';

const SECRET = process.env.JWT_SECRET as string;
const baseEnv = {
  DATABASE_URL: 'mysql://db',
  JWT_SECRET: 'this-is-a-long-production-jwt-secret-value',
};

describe('F-02b: only full session tokens authenticate', () => {
  const protectedApp = express();
  protectedApp.get('/me', auth, (req, res) => { res.json({ id: req.user?.id }); });

  it('accepts a normal user session token', async () => {
    const token = jwt.sign({ userId: 'u1' }, SECRET, { expiresIn: '1h' });
    const res = await request(protectedApp).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('u1');
  });

  it('rejects the 2FA login challenge token (password-only step must not be a session)', async () => {
    const challenge = jwt.sign({ userId: 'u1', purpose: '2fa-login' }, SECRET, { expiresIn: '5m' });
    const res = await request(protectedApp).get('/me').set('Authorization', `Bearer ${challenge}`);
    expect(res.status).toBe(401);
  });

  it('rejects scoped tokens even when they carry a userId', async () => {
    const scoped = jwt.sign({ userId: 'u1', scope: 'response-session' }, SECRET, { expiresIn: '5m' });
    expect((await request(protectedApp).get('/me').set('Authorization', `Bearer ${scoped}`)).status).toBe(401);
  });

  it('rejects expired tokens, wrong secrets and alg=none', async () => {
    const expired = jwt.sign({ userId: 'u1' }, SECRET, { expiresIn: -10 });
    const wrong = jwt.sign({ userId: 'u1' }, 'another-secret-another-secret-1234');
    const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"userId":"u1"}').toString('base64url')}.`;
    for (const t of [expired, wrong, none]) {
      expect((await request(protectedApp).get('/me').set('Authorization', `Bearer ${t}`)).status).toBe(401);
    }
  });

  it('rejects a missing token', async () => {
    expect((await request(protectedApp).get('/me')).status).toBe(401);
  });
});

describe('F-12 / F-13: CORS origins are environment driven', () => {
  it('uses exactly the configured production origins (no hard-coded extra)', () => {
    const config = createConfig({ ...baseEnv, NODE_ENV: 'production', ALLOWED_ORIGINS: 'https://staging.example.com' });
    expect(config.allowedOrigins).toEqual(['https://staging.example.com']);
    expect(config.allowedOrigins).not.toContain('https://open-survey-builder.vercel.app');
  });

  it('merges FRONTEND_URL with ALLOWED_ORIGINS and normalises entries', () => {
    const config = createConfig({
      ...baseEnv, NODE_ENV: 'production',
      FRONTEND_URL: 'https://a.example.com/', ALLOWED_ORIGINS: 'https://b.example.com, not a url, ftp://x.example.com',
    });
    expect(config.allowedOrigins.sort()).toEqual(['https://a.example.com', 'https://b.example.com']);
  });

  it('falls back to the legacy origin only when production has no origin configured, and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const config = createConfig({ ...baseEnv, NODE_ENV: 'production' });
    expect(config.allowedOrigins).toEqual(['https://open-survey-builder.vercel.app']);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('never allows a wildcard origin', () => {
    const config = createConfig({ ...baseEnv, NODE_ENV: 'production', ALLOWED_ORIGINS: '*,https://ok.example.com' });
    expect(config.allowedOrigins).toEqual(['https://ok.example.com']);
  });

  it('answers a preflight for an allowed local origin with credentials and the custom header', async () => {
    const res = await request(app)
      .options('/api/surveys/respond')
      .set('Origin', 'http://localhost:8080')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-response-session-token,authorization');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:8080');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-headers']?.toLowerCase()).toContain('x-response-session-token');
  });

  it('rejects an unlisted origin without echoing it', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://evil.example.com');
    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('exposes the throttling headers to the browser', async () => {
    const res = await request(app)
      .options('/api/surveys/respond')
      .set('Origin', 'http://localhost:8080')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.status).toBe(204);
    const origin = await request(app).get('/health').set('Origin', 'http://localhost:8080');
    expect(origin.headers['access-control-expose-headers']).toContain('Retry-After');
  });
});

describe('F-06: security headers', () => {
  it('sends a locked-down CSP, nosniff, framing and permissions policies', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('does not send HSTS outside production (local http must not be pinned)', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['strict-transport-security']).toBeUndefined();
  });
});

describe('F-17: health and readiness', () => {
  beforeEach(() => { vi.mocked(prisma.$queryRaw).mockReset(); });

  it('liveness does not touch the database', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('readiness is ok when the database answers', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ 1: 1 }] as never);
    const res = await request(app).get('/api/health/ready');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('readiness returns 503 with a generic body and no error details when the database is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error('connect ECONNREFUSED mysql://user:pw@host:3306/db'));
    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'degraded', database: 'unavailable' });
    expect(JSON.stringify(res.body)).not.toMatch(/mysql|pw|ECONNREFUSED/);
  });
});

describe('F-08: public rate limits', () => {
  afterEach(() => resetRateLimitBuckets());

  const limitedApp = (hops: number, env: NodeJS.ProcessEnv = {}) => {
    const a = express();
    a.set('trust proxy', hops);
    a.use(express.json());
    const limits = createPublicRateLimits(env);
    a.post('/insights/:publicCode', limits.insights, limits.insightsPerSession, (_req, res) => { res.json({ ok: true }); });
    a.post('/respond', limits.submit, limits.submitPerResponse, (_req, res) => { res.json({ ok: true }); });
    a.post('/access/:publicCode', limits.access, (_req, res) => { res.json({ ok: true }); });
    return a;
  };

  it('lets a realistic classroom share one IP (50 respondents x 12 requests) without a false 429', async () => {
    const a = limitedApp(1);
    let blocked = 0;
    for (let respondent = 0; respondent < 50; respondent += 1) {
      const sessionId = `session-${respondent}`;
      for (let i = 0; i < 10; i += 1) {
        const res = await request(a).post('/insights/abc').set('X-Forwarded-For', '203.0.113.9').send({ sessionId, eventType: 'form_view' });
        if (res.status === 429) blocked += 1;
      }
      const res = await request(a).post('/respond').set('X-Forwarded-For', '203.0.113.9').send({ responseId: `resp-${respondent}` });
      if (res.status === 429) blocked += 1;
    }
    expect(blocked).toBe(0);
  });

  it('still throttles one session that floods insight events (identity bucket)', async () => {
    const a = limitedApp(1);
    const statuses: number[] = [];
    for (let i = 0; i < 125; i += 1) {
      statuses.push((await request(a).post('/insights/abc').set('X-Forwarded-For', '203.0.113.9').send({ sessionId: 'same' })).status);
    }
    expect(statuses.slice(0, 120).every((s) => s === 200)).toBe(true);
    expect(statuses.slice(120).every((s) => s === 429)).toBe(true);
    // a different respondent behind the same IP is unaffected
    expect((await request(a).post('/insights/abc').set('X-Forwarded-For', '203.0.113.9').send({ sessionId: 'other' })).status).toBe(200);
  });

  it('caps repeated final-submit retries for one response id but not for another', async () => {
    const a = limitedApp(1);
    for (let i = 0; i < 30; i += 1) {
      expect((await request(a).post('/respond').send({ responseId: 'r1' })).status).toBe(200);
    }
    expect((await request(a).post('/respond').send({ responseId: 'r1' })).status).toBe(429);
    expect((await request(a).post('/respond').send({ responseId: 'r2' })).status).toBe(200);
  });

  it('keeps the password-unlock limit strict, per IP and per form', async () => {
    const a = limitedApp(1);
    for (let i = 0; i < 10; i += 1) expect((await request(a).post('/access/formA')).status).toBe(200);
    const blocked = await request(a).post('/access/formA');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect((await request(a).post('/access/formB')).status).toBe(200);
  });

  it('sends RateLimit headers', async () => {
    const res = await request(limitedApp(1)).post('/access/formA');
    expect(res.headers['ratelimit-limit']).toBe('10');
    expect(res.headers['ratelimit-remaining']).toBe('9');
  });

  it('honours per-environment overrides and ignores invalid ones', () => {
    const s = getPublicRateLimitSettings({ PUBLIC_RATE_LIMIT_SUBMIT_MAX: '5', PUBLIC_RATE_LIMIT_INSIGHTS_MAX: 'abc', PUBLIC_RATE_LIMIT_ACCESS_MAX: '0' });
    expect(s.submit.maxRequests).toBe(5);
    expect(s.insights.maxRequests).toBe(1200);
    expect(s.access.maxRequests).toBe(10);
  });

  describe('client address resolution (spoofing and shared networks)', () => {
    const keyFor = async (hops: number, xff: string) => {
      const a = express();
      a.set('trust proxy', hops);
      a.get('/k', createRateLimitMiddleware({ keyPrefix: 'k', maxRequests: 1000, windowMs: 1000 }), (req, res) => { res.json({ ip: req.ip }); });
      process.env.RATE_LIMIT_DIAGNOSTICS = 'true';
      const res = await request(a).get('/k').set('X-Forwarded-For', xff);
      delete process.env.RATE_LIMIT_DIAGNOSTICS;
      return { bucket: res.headers['x-ratelimit-bucket'] as string, ip: res.body.ip as string };
    };

    it('1 hop: a client cannot pick its own bucket by prepending addresses', async () => {
      const one = await keyFor(1, '198.51.100.1, 10.0.0.1');
      const spoofed = await keyFor(1, '6.6.6.6, 198.51.100.1, 10.0.0.1');
      expect(one.ip).toBe('10.0.0.1');
      expect(spoofed.bucket).toBe(one.bucket);
    });

    it('2 hops (Vercel -> Railway): distinct clients get distinct buckets, spoofed leading entries are ignored', async () => {
      const a = await keyFor(2, '198.51.100.1, 10.0.0.1');
      const b = await keyFor(2, '198.51.100.2, 10.0.0.1');
      const spoofA = await keyFor(2, '9.9.9.9, 198.51.100.1, 10.0.0.1');
      expect(a.ip).toBe('198.51.100.1');
      expect(a.bucket).not.toBe(b.bucket);
      expect(spoofA.bucket).toBe(a.bucket);
    });

    it('1 hop behind a 2-proxy chain would put every visitor in the proxy bucket (documented risk)', async () => {
      const a = await keyFor(1, '198.51.100.1, 10.0.0.1');
      const b = await keyFor(1, '198.51.100.2, 10.0.0.1');
      expect(a.bucket).toBe(b.bucket);
    });

    it('parses TRUST_PROXY_HOPS safely', () => {
      expect(parseTrustProxyHops(undefined)).toBe(1);
      expect(parseTrustProxyHops('')).toBe(1);
      expect(parseTrustProxyHops('2')).toBe(2);
      expect(parseTrustProxyHops('-1')).toBe(1);
      expect(parseTrustProxyHops('99')).toBe(1);
      expect(parseTrustProxyHops('x')).toBe(1);
    });
  });

  it('F-09: tracked buckets stay below the hard ceiling under a key flood', () => {
    const limit = createRateLimitMiddleware({ keyPrefix: 'flood', maxRequests: 1, windowMs: 60_000 });
    const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() } as never;
    for (let i = 0; i < 60_000; i += 1) {
      limit({ ip: `ip-${i}`, headers: {}, socket: {} } as never, res, vi.fn());
    }
    expect(getRateLimitBucketCount()).toBeLessThanOrEqual(50_000);
  });
});
