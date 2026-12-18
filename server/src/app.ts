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
  updateProfileStatus,
  requestPasswordReset,
  resetPasswordWithToken,
} from './controllers/auth.js';
import {
  trackSurveyInsightEvent,
  getSurveyInsights,
} from './controllers/survey-insights.js';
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
import { config } from './config.js';

export const app = express();
app.disable('x-powered-by');
// Railway (and most reverse proxies) set X-Forwarded-For; required for accurate rate-limit keys.
app.set('trust proxy', 1);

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

const publicWriteRateLimit = createRateLimitMiddleware({
  keyPrefix: 'public-write',
  maxRequests: 30,
  windowMs: 5 * 60 * 1000,
});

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
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
}));
app.use((_, res, next) => {
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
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

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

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
app.put('/api/auth/admin/profiles/:id', auth, updateProfileStatus);

app.get('/api/surveys/folders', auth, getFolders);
app.post('/api/surveys/folders', auth, createFolder);
app.put('/api/surveys/folders/:id', auth, updateFolder);
app.delete('/api/surveys/folders/:id', auth, deleteFolder);

app.post('/api/surveys/respond', publicWriteRateLimit, optionalAuth, submitResponse);
app.get('/api/surveys/respond/session/:responseId', optionalAuth, getResponseSession);
app.post('/api/surveys/:surveyId/response-session', publicWriteRateLimit, optionalAuth, startResponseSession);

app.post(
  '/api/surveys/recordings/upload',
  publicWriteRateLimit,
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
app.post('/api/surveys/public/:publicCode/access', publicWriteRateLimit, unlockPublicForm);
app.post('/api/surveys/public/:publicCode/insights', publicWriteRateLimit, trackSurveyInsightEvent);
app.get('/api/surveys/public/:publicCode', getSurveyByPublicCode);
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
  const url = buildAvatarUrl(req, req.file.filename);
  res.json({ url });
});

app.post('/api/upload/branding', avatarUploadRateLimit, auth, brandingUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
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

  res.status(500).json({ message: 'Internal server error' });
}) as express.ErrorRequestHandler);
