import cors from 'cors';
import express from 'express';
import multer from 'multer';
import {
  register,
  login,
  verifyTwoFactorLogin,
  getTwoFactorStatus,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  getProfile,
  updateProfile,
  updatePassword,
  exportAccountData,
  deleteAccount,
  getPendingProfiles,
  listUsers,
  updateProfileStatus,
  requestPasswordReset,
  resetPasswordWithToken,
} from './controllers/auth.js';
import {
  trackSurveyInsightEvent,
  getSurveyInsights,
} from './controllers/survey-insights.js';
import { getDashboardAnalytics } from './controllers/dashboard-analytics.js';
import {
  listSurveyRevisions,
  restoreSurveyRevision,
} from './controllers/survey-revisions.js';
import {
  getSurveys,
  getSurveyById,
  getSurveyByPublicCode,
  createSurvey,
  updateSurvey,
  deleteSurvey,
  submitResponse,
  getSurveyResponses,
  deleteResponses,
  getFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  getSurveyRecordings,
  deleteRecording,
  getRecordingFile,
  getResponseSession,
  startResponseSession,
  uploadRecording,
} from './controllers/survey.js';
import { unlockPublicForm } from './controllers/public-form-access.js';
import {
  avatarUpload,
  avatarUploadsDir,
  brandingUpload,
  brandingUploadsDir,
  rejectInvalidImageUpload,
  buildAvatarUrl,
  buildBrandingUrl,
  recordingUpload,
  sanitizeUploadedSvgFile,
} from './uploads.js';
import {
  createTeam,
  getTeams,
  getTeamMembers,
  updateTeamMemberRole,
  removeTeamMember,
  updateTeam,
  deleteTeam,
  sendInvitation,
  getTeamInvitations,
  getUserInvitations,
  acceptInvitation,
  rejectInvitation,
} from './controllers/team.js';
import {
  listCustomDomains,
  createCustomDomain,
  updateCustomDomain,
  deleteCustomDomain,
  createDomainRoute,
  updateDomainRoute,
  deleteDomainRoute,
  resolveCustomDomainRoute,
} from './controllers/custom-domains.js';
import { auth, optionalAuth } from './middleware/auth.js';
import { createRateLimitMiddleware } from './middleware/rate-limit.js';
import { createPublicRateLimits } from './middleware/public-rate-limits.js';
import { config } from './config.js';
import { prisma } from './prisma.js';

export const app = express();
app.disable('x-powered-by');
// Number of trusted reverse-proxy hops in front of the app (default 1 = Railway edge only).
// Behind Vercel -> Railway the real client may be one hop further out; see
// docs/FINAL_PROJECT_RELEASE/RATE_LIMIT_DECISION (TRUST_PROXY_HOPS) before changing it.
app.set('trust proxy', config.trustProxyHops);

// Production (and automated tests) keep a tight brute-force window.
// Local development allows more retries so register→login and pending-approval
// retries on the shared localhost IP are not blocked for 15 minutes after a
// handful of attempts. Production rate limiting is unchanged.
const authWindowMs = 15 * 60 * 1000;
const authMaxRequests = process.env.NODE_ENV === 'development' ? 100 : 10;

const loginRateLimit = createRateLimitMiddleware({
  keyPrefix: 'auth-login',
  maxRequests: authMaxRequests,
  windowMs: authWindowMs,
  message: 'Too many login attempts. Please try again later.',
});

const registerRateLimit = createRateLimitMiddleware({
  keyPrefix: 'auth-register',
  maxRequests: authMaxRequests,
  windowMs: authWindowMs,
  message: 'Too many registration attempts. Please try again later.',
});

const passwordResetRateLimit = createRateLimitMiddleware({
  keyPrefix: 'auth-password-reset',
  maxRequests: authMaxRequests,
  windowMs: authWindowMs,
  message: 'Too many password reset attempts. Please try again later.',
});

// F-08: separate, endpoint-specific public limits (see middleware/public-rate-limits.ts).
const publicLimits = createPublicRateLimits();

const avatarUploadRateLimit = createRateLimitMiddleware({
  keyPrefix: 'avatar-upload',
  maxRequests: 10,
  windowMs: 5 * 60 * 1000,
});

const invitationRateLimit = createRateLimitMiddleware({
  keyPrefix: 'team-invitation',
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
});

const isProductionRuntime = process.env.NODE_ENV === 'production';

app.use(cors({
  origin: (origin, callback) => {
    // Non-browser / same-origin proxy requests may omit Origin.
    if (!origin) {
      callback(null, true);
      return;
    }

    if (config.allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    // Local Vite can bind any free port; allow loopback http only outside production.
    if (!isProductionRuntime) {
      try {
        const url = new URL(origin);
        if (
          url.protocol === 'http:'
          && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
        ) {
          callback(null, true);
          return;
        }
      } catch {
        // fall through to deny
      }
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-response-session-token'],
  // Lets the browser read the throttling hints on 429 responses.
  exposedHeaders: ['Retry-After', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
  optionsSuccessStatus: 204,
}));
app.use((_, res, next) => {
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  // F-06: this origin only serves JSON and uploaded images, never HTML. A locked-down CSP
  // keeps an uploaded/reflected document inert (no script, no framing, no sub-resources).
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  );
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // F-06: HSTS only where TLS is terminated for us (production); never on local http.
  if (isProductionRuntime) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '10mb' }));

app.use('/uploads/avatars', express.static(avatarUploadsDir, {
  fallthrough: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
  },
}));

app.use('/uploads/branding', express.static(brandingUploadsDir, {
  fallthrough: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
  },
}));

// Liveness: the process is up. Deliberately does not touch the database so a DB blip
// cannot make the platform restart a healthy process.
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// F-17 readiness: also verifies database connectivity. Returns a generic body only —
// no connection string, host or driver error text is ever exposed.
const readinessHandler: express.RequestHandler = async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'ok' });
  } catch {
    console.error('[health] database readiness check failed');
    res.status(503).json({ status: 'degraded', database: 'unavailable' });
  }
};
app.get('/health/ready', readinessHandler);
app.get('/api/health/ready', readinessHandler);

// Same-origin proxy path used by Vercel (`/api/*` → Railway `/api/*`).
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/system/capabilities', (_req, res) => {
  res.json(config.capabilities);
});

app.post('/api/auth/register', registerRateLimit, register);
app.post('/api/auth/login', loginRateLimit, login);
app.post('/api/auth/2fa/login', loginRateLimit, verifyTwoFactorLogin);
app.get('/api/auth/2fa/status', auth, getTwoFactorStatus);
app.post('/api/auth/2fa/setup', auth, setupTwoFactor);
app.post('/api/auth/2fa/enable', auth, enableTwoFactor);
app.post('/api/auth/2fa/disable', auth, disableTwoFactor);
app.post('/api/auth/request-reset', passwordResetRateLimit, requestPasswordReset);
app.post('/api/auth/reset-password', passwordResetRateLimit, resetPasswordWithToken);

app.get('/api/auth/admin/pending', auth, getPendingProfiles);
app.get('/api/auth/admin/users', auth, listUsers);
app.put('/api/auth/admin/profiles/:id', auth, updateProfileStatus);

app.get('/api/surveys/folders', auth, getFolders);
app.post('/api/surveys/folders', auth, createFolder);
app.put('/api/surveys/folders/:id', auth, updateFolder);
app.delete('/api/surveys/folders/:id', auth, deleteFolder);

app.post('/api/surveys/respond', publicLimits.submit, publicLimits.submitPerResponse, optionalAuth, submitResponse);
app.get('/api/surveys/respond/session/:responseId', publicLimits.read, optionalAuth, getResponseSession);
app.post('/api/surveys/:surveyId/response-session', publicLimits.responseSession, optionalAuth, startResponseSession);

app.post(
  '/api/surveys/recordings/upload',
  publicLimits.recordingUpload,
  optionalAuth,
  (req, res, next) => {
    recordingUpload.single('recording')(req, res, (error) => {
      if (!error) {
        next();
        return;
      }

      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file is too large'
          : error.message || 'Invalid recording upload';
        res.status(400).json({ message });
        return;
      }

      const message = error instanceof Error ? error.message : 'Invalid recording upload';
      if (
        /multipart|boundary|Unexpected end of form|Unexpected field|File too large|Invalid file type/i.test(message)
      ) {
        res.status(400).json({ message: message.startsWith('Invalid file type') ? message : 'Recording file is required' });
        return;
      }

      next(error);
    });
  },
  uploadRecording,
);
app.delete('/api/surveys/recordings/:id', auth, deleteRecording);
app.get('/api/surveys/recordings/:id/file', auth, getRecordingFile);

app.get('/api/surveys', auth, getSurveys);
app.get('/api/surveys/analytics/overview', auth, getDashboardAnalytics);
app.post('/api/surveys/public/:publicCode/access', publicLimits.access, unlockPublicForm);
app.post('/api/surveys/public/:publicCode/insights', publicLimits.insights, publicLimits.insightsPerSession, trackSurveyInsightEvent);
app.get('/api/surveys/public/:publicCode', publicLimits.read, getSurveyByPublicCode);
app.post('/api/surveys', auth, createSurvey);

app.get('/api/surveys/:id', auth, getSurveyById);
app.put('/api/surveys/:id', auth, updateSurvey);
app.delete('/api/surveys/:id', auth, deleteSurvey);
app.get('/api/surveys/:surveyId/insights', auth, getSurveyInsights);
app.get('/api/surveys/:surveyId/revisions', auth, listSurveyRevisions);
app.post('/api/surveys/:surveyId/revisions/:revisionId/restore', auth, restoreSurveyRevision);

app.get('/api/surveys/:surveyId/responses', auth, getSurveyResponses);
app.delete('/api/surveys/:surveyId/responses', auth, deleteResponses);
app.get('/api/surveys/:surveyId/recordings', auth, getSurveyRecordings);

app.post('/api/teams', auth, createTeam);
app.get('/api/teams', auth, getTeams);
app.get('/api/teams/:teamId/members', auth, getTeamMembers);
app.put('/api/teams/:teamId/members/:userId', auth, updateTeamMemberRole);
app.delete('/api/teams/:teamId/members/:userId', auth, removeTeamMember);
app.put('/api/teams/:teamId', auth, updateTeam);
app.delete('/api/teams/:teamId', auth, deleteTeam);

app.post('/api/teams/:teamId/invitations', invitationRateLimit, auth, sendInvitation);
app.get('/api/teams/:teamId/invitations', auth, getTeamInvitations);
app.get('/api/invitations', auth, getUserInvitations);
app.post('/api/invitations/:invitationId/accept', auth, acceptInvitation);
app.post('/api/invitations/:invitationId/reject', auth, rejectInvitation);

app.get('/api/custom-domains/resolve', resolveCustomDomainRoute);
app.get('/api/custom-domains', auth, listCustomDomains);
app.post('/api/custom-domains', auth, createCustomDomain);
app.put('/api/custom-domains/:id', auth, updateCustomDomain);
app.delete('/api/custom-domains/:id', auth, deleteCustomDomain);
app.post('/api/custom-domains/:id/routes', auth, createDomainRoute);
app.put('/api/custom-domains/:id/routes/:routeId', auth, updateDomainRoute);
app.delete('/api/custom-domains/:id/routes/:routeId', auth, deleteDomainRoute);

app.get('/api/auth/profile', auth, getProfile);
app.put('/api/auth/profile', auth, updateProfile);
app.post('/api/auth/password', auth, updatePassword);
app.get('/api/auth/export', auth, exportAccountData);
app.delete('/api/auth/profile', auth, deleteAccount);

app.post('/api/upload', avatarUploadRateLimit, auth, avatarUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  if (rejectInvalidImageUpload(req.file)) {
    return res.status(400).json({ message: 'Invalid file type. Only image files are allowed.' });
  }
  const url = buildAvatarUrl(req, req.file.filename);
  res.json({ url });
});

app.post('/api/upload/branding', avatarUploadRateLimit, auth, brandingUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  if (rejectInvalidImageUpload(req.file)) {
    return res.status(400).json({ message: 'Invalid file type. Only SVG, PNG, JPG, JPEG, or WebP images are allowed.' });
  }
  try {
    sanitizeUploadedSvgFile(req.file.path);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : 'Failed to process uploaded image',
    });
  }
  const url = buildBrandingUrl(req, req.file.filename);
  res.json({ url });
});

// Unknown API routes answer with JSON (not Express' default HTML page).
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Not found', code: 'NOT_FOUND' });
});

app.use(((error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof Error && error.message === 'Not allowed by CORS') {
    res.status(403).json({ message: 'Origin not allowed' });
    return;
  }

  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded file is too large'
      : error.message;
    res.status(400).json({ message });
    return;
  }

  if (error instanceof Error && error.message.startsWith('Invalid file type')) {
    res.status(400).json({ message: error.message });
    return;
  }

  if (
    error instanceof Error &&
    /multipart|boundary|Unexpected end of form|Unexpected field/i.test(error.message)
  ) {
    res.status(400).json({ message: 'Recording file is required' });
    return;
  }

  // body-parser errors are client mistakes, not server faults.
  const bodyError = error as { type?: string; status?: number } | null;
  if (bodyError?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Request body is not valid JSON', code: 'INVALID_JSON' });
    return;
  }
  if (bodyError?.type === 'entity.too.large') {
    res.status(413).json({ message: 'Request body is too large', code: 'PAYLOAD_TOO_LARGE' });
    return;
  }

  res.status(500).json({ message: 'Internal server error' });
}) as express.ErrorRequestHandler);
