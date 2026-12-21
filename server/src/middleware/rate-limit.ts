import { createHash } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

interface RateLimitOptions {
  keyPrefix: string;
  maxRequests: number;
  message?: string;
  windowMs: number;
  /**
   * Optional extra key dimension (e.g. a response id). Return null/empty to use the
   * client IP only. The result is appended to the IP so buckets stay per-client.
   */
  keySuffix?: (req: Request) => string | null | undefined;
  /**
   * When true the bucket is keyed ONLY by `keySuffix` (never by the IP). Use for limits
   * that must follow an identity (a response session) rather than a network, so a shared
   * NAT / proxy address cannot exhaust another respondent's allowance.
   */
  ignoreClientIp?: boolean;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

/** Above this many tracked clients, expired buckets are swept so the map cannot grow without bound. */
const PRUNE_THRESHOLD = 5000;
/**
 * Hard ceiling (F-09). If the sweep cannot free enough room (a flood of distinct keys inside one
 * window) the oldest buckets are evicted, so process memory stays bounded. Eviction can only ever
 * make the limiter more lenient for the evicted keys; it can never block a legitimate client.
 */
const MAX_TRACKED_BUCKETS = 50_000;

/** Expired-bucket sweeps are O(n); run at most once per second so a busy server pays almost nothing. */
const SWEEP_INTERVAL_MS = 1000;
let lastSweepAt = 0;

const pruneExpiredBuckets = (now: number) => {
  if (buckets.size >= PRUNE_THRESHOLD && now - lastSweepAt >= SWEEP_INTERVAL_MS) {
    lastSweepAt = now;
    buckets.forEach((bucket, key) => {
      if (bucket.resetAt <= now) buckets.delete(key);
    });
  }
  if (buckets.size >= MAX_TRACKED_BUCKETS) {
    // Evict the oldest 10% (Map iterates in insertion order) so eviction cost is amortised.
    let toEvict = buckets.size - Math.floor(MAX_TRACKED_BUCKETS * 0.9);
    for (const key of buckets.keys()) {
      if (toEvict <= 0) break;
      buckets.delete(key);
      toEvict -= 1;
    }
  }
};

/**
 * Client key = the address Express resolved with the configured `trust proxy` hop count.
 * The raw X-Forwarded-For header is never read here: only Express can decide how many
 * hops are trustworthy, so a spoofed leftmost entry cannot choose its own bucket.
 */
const getClientKey = (req: Request) => req.ip || req.socket.remoteAddress || 'unknown';

/** Test helper — clears in-memory buckets between rate-limit cases. */
export const resetRateLimitBuckets = () => {
  buckets.clear();
  lastSweepAt = 0;
};

/** Test helper — number of live buckets. */
export const getRateLimitBucketCount = () => buckets.size;

const diagnosticsEnabled = () => process.env.RATE_LIMIT_DIAGNOSTICS === 'true';

export const createRateLimitMiddleware = ({
  keyPrefix,
  maxRequests,
  message = 'Too many requests',
  windowMs,
  keySuffix,
  ignoreClientIp = false,
}: RateLimitOptions) => (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const suffix = keySuffix?.(req) || '';
  if (ignoreClientIp && !suffix) {
    // Identity not present on this request: the identity-keyed limit does not apply.
    next();
    return;
  }
  const identity = ignoreClientIp ? suffix : `${getClientKey(req)}${suffix ? `|${suffix}` : ''}`;
  const key = `${keyPrefix}:${identity}`;
  let bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 1, resetAt: now + windowMs };
  } else {
    bucket.count += 1;
  }
  buckets.set(key, bucket);

  const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  res.setHeader('RateLimit-Limit', String(maxRequests));
  res.setHeader('RateLimit-Remaining', String(Math.max(0, maxRequests - bucket.count)));
  res.setHeader('RateLimit-Reset', String(resetSeconds));
  if (diagnosticsEnabled()) {
    // Opaque bucket fingerprint (no address leaves the server) so operators can verify that
    // different networks land in different buckets behind the real proxy chain.
    res.setHeader(
      'X-RateLimit-Bucket',
      createHash('sha256').update(`${keyPrefix}:${getClientKey(req)}`).digest('hex').slice(0, 8),
    );
  }

  if (bucket.count > maxRequests) {
    res.setHeader('Retry-After', String(resetSeconds));
    res.status(429).json({ message });
    return;
  }

  next();
};
