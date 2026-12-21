import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { createRateLimitMiddleware, resetRateLimitBuckets } from '../src/middleware/rate-limit.js';

const run = (limit: ReturnType<typeof createRateLimitMiddleware>, ip: string) => {
  const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;
  limit({ ip, headers: {}, socket: {} } as unknown as Request, res, next);
  return { res, next };
};

describe('rate limiter (Phase 4)', () => {
  afterEach(() => {
    vi.useRealTimers();
    resetRateLimitBuckets();
  });

  it('still limits a client after maxRequests', () => {
    const limit = createRateLimitMiddleware({ keyPrefix: 'p4', maxRequests: 2, windowMs: 1000 });
    expect(run(limit, '1.1.1.1').next).toHaveBeenCalled();
    expect(run(limit, '1.1.1.1').next).toHaveBeenCalled();
    const blocked = run(limit, '1.1.1.1');
    expect(blocked.next).not.toHaveBeenCalled();
    expect(blocked.res.status).toHaveBeenCalledWith(429);
  });

  it('sweeps expired buckets so memory stays bounded, without forgetting live clients', () => {
    vi.useFakeTimers();
    const limit = createRateLimitMiddleware({ keyPrefix: 'p4b', maxRequests: 1, windowMs: 1000 });
    for (let i = 0; i < 6000; i += 1) run(limit, `10.0.${Math.floor(i / 250)}.${i % 250}`);
    vi.advanceTimersByTime(2000);
    run(limit, '9.9.9.9'); // triggers the sweep, then counts as the first request of a fresh client
    expect(run(limit, '9.9.9.9').res.status).toHaveBeenCalledWith(429); // live client is still limited
    expect(run(limit, '10.0.0.1').next).toHaveBeenCalled(); // an expired client starts a fresh window
  });
});
