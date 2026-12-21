import type { Request } from 'express';
import { createRateLimitMiddleware } from './rate-limit.js';

/**
 * Public (respondent-facing) rate limits — F-08.
 *
 * Measured respondent cost (real browser run, 6-page survey with a termination-free path):
 *   1 public-survey GET, 1 response-session POST, ~10 insight events (view/start/page/submit),
 *   1 final submit, plus partial saves when enabled. A refresh adds a view event and a session read.
 * The previous single bucket (30 requests / 5 min / IP, shared by every public write endpoint)
 * therefore allowed ONE to TWO respondents per IP per 5 minutes and produced false 429s for
 * classrooms, offices and mobile carrier NAT.
 *
 * Design: separate buckets per endpoint class, sized from the measured cost with ~10x burst
 * headroom, plus identity-keyed buckets (response id / insight session) that cap an individual
 * client independently of the network it shares. Brute-force-sensitive endpoints (password
 * unlock) stay strict and are keyed per IP + form.
 */
export interface LimitSetting {
  maxRequests: number;
  windowMs: number;
}

export interface PublicRateLimitSettings {
  read: LimitSetting;
  insights: LimitSetting;
  insightsPerSession: LimitSetting;
  responseSession: LimitSetting;
  submit: LimitSetting;
  submitPerResponse: LimitSetting;
  access: LimitSetting;
  recordingUpload: LimitSetting;
}

const FIVE_MIN = 5 * 60 * 1000;
const FIFTEEN_MIN = 15 * 60 * 1000;

const defaults: PublicRateLimitSettings = {
  read: { maxRequests: 600, windowMs: FIVE_MIN },
  insights: { maxRequests: 1200, windowMs: FIVE_MIN },
  insightsPerSession: { maxRequests: 120, windowMs: FIVE_MIN },
  responseSession: { maxRequests: 120, windowMs: FIVE_MIN },
  submit: { maxRequests: 240, windowMs: FIVE_MIN },
  submitPerResponse: { maxRequests: 30, windowMs: FIVE_MIN },
  access: { maxRequests: 10, windowMs: FIFTEEN_MIN },
  recordingUpload: { maxRequests: 30, windowMs: FIVE_MIN },
};

const envNames: Record<keyof PublicRateLimitSettings, string> = {
  read: 'PUBLIC_RATE_LIMIT_READ_MAX',
  insights: 'PUBLIC_RATE_LIMIT_INSIGHTS_MAX',
  insightsPerSession: 'PUBLIC_RATE_LIMIT_INSIGHTS_SESSION_MAX',
  responseSession: 'PUBLIC_RATE_LIMIT_SESSION_MAX',
  submit: 'PUBLIC_RATE_LIMIT_SUBMIT_MAX',
  submitPerResponse: 'PUBLIC_RATE_LIMIT_SUBMIT_RESPONSE_MAX',
  access: 'PUBLIC_RATE_LIMIT_ACCESS_MAX',
  recordingUpload: 'PUBLIC_RATE_LIMIT_UPLOAD_MAX',
};

/** Each maximum can be overridden per environment (staging vs production) with a positive integer. */
export const getPublicRateLimitSettings = (env: NodeJS.ProcessEnv = process.env): PublicRateLimitSettings => {
  const result = { ...defaults };
  (Object.keys(envNames) as Array<keyof PublicRateLimitSettings>).forEach((name) => {
    const raw = env[envNames[name]]?.trim();
    if (!raw) return;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 1_000_000) {
      result[name] = { ...defaults[name], maxRequests: parsed };
    }
  });
  return result;
};

const stringFrom = (value: unknown, maxLength = 128) => (
  typeof value === 'string' && value.length > 0 && value.length <= maxLength ? value : null
);

const bodyField = (req: Request, field: string) => {
  const body = req.body as Record<string, unknown> | undefined;
  return body && typeof body === 'object' ? stringFrom(body[field]) : null;
};

export const createPublicRateLimits = (env: NodeJS.ProcessEnv = process.env) => {
  const s = getPublicRateLimitSettings(env);
  return {
    read: createRateLimitMiddleware({ keyPrefix: 'public-read', ...s.read }),
    insights: createRateLimitMiddleware({ keyPrefix: 'public-insights', ...s.insights }),
    insightsPerSession: createRateLimitMiddleware({
      keyPrefix: 'public-insights-session',
      ...s.insightsPerSession,
      ignoreClientIp: true,
      keySuffix: (req) => bodyField(req, 'sessionId'),
    }),
    responseSession: createRateLimitMiddleware({ keyPrefix: 'public-response-session', ...s.responseSession }),
    submit: createRateLimitMiddleware({ keyPrefix: 'public-submit', ...s.submit }),
    submitPerResponse: createRateLimitMiddleware({
      keyPrefix: 'public-submit-response',
      ...s.submitPerResponse,
      ignoreClientIp: true,
      keySuffix: (req) => bodyField(req, 'responseId'),
    }),
    access: createRateLimitMiddleware({
      keyPrefix: 'public-access',
      ...s.access,
      keySuffix: (req) => stringFrom(req.params.publicCode, 100),
      message: 'Too many unlock attempts. Please try again later.',
    }),
    recordingUpload: createRateLimitMiddleware({ keyPrefix: 'public-recording-upload', ...s.recordingUpload }),
  };
};
