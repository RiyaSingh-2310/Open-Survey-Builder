# Phase 5A — Production Readiness & Stabilization

**Date:** 2026-12-16  
**Status:** Complete. **Stopped — awaiting explicit approval before any deployment.**

No Vercel/production deploy. No production DB. No `backup.sql` restore. Postgres migration archive preserved.

---

## 1. Public survey `Preparing…` — root cause and fix

### Root cause

In `useSurveyResponseLogic`, the session-start `useEffect` depended on `isStartingSession` and early-returned when it was `true`:

1. Effect starts → `setIsStartingSession(true)`
2. Dependency change re-runs the effect → cleanup sets `active = false` on the in-flight request
3. New run sees `isStartingSession === true` and returns without starting another request
4. Cancelled request’s `finally` skips clearing the flag (`if (active)`)
5. UI stuck on **Preparing…** forever (also aggravated by React Strict Mode double-mount)

Session API often still returned **201**, but tokens never landed in state.

### Fix (minimal)

- Removed `isStartingSession` from the effect dependency array and from the start guard.
- Keep `active` cancellation for unmount/dep changes only.
- Set loading true at effect entry; clear only when the active run finishes.

File: `src/hooks/survey/useSurveyResponseLogic.ts`

### Regression test

`tests/use-survey-response-session.test.ts` — asserts the `/response-session` effect deps do **not** include `isStartingSession` and do not early-return on that flag.

### Verification (cold load, no draft seed)

1. Cleared `survey-response-draft:*` from localStorage
2. Loaded `/p/oI57qn7S1hg` cold → button **Submit Response** (not Preparing…)
3. `POST .../response-session` → 201; draft written after success
4. Submitted “Phase5A cold-load answer” → `POST /api/surveys/respond` → **201**
5. MySQL row + owner `GET .../responses` → **2** submitted; Answers UI **“2 total”**

---

## 2. Test failure triage and results

### Backend (was 3 fail → **78/78 PASS**)

| Test | Verdict | Action |
|------|---------|--------|
| `auth.security.test.ts` creates pending | Stale mock — missing `user.count` used for first-admin | Mock `count: 1` |
| `capabilities.test.ts` passwordReset | Stale expectation — reset **is** implemented and honors `PASSWORD_RESET_ENABLED` | Expect `enabled: true` when env set |
| `surveys.ownership.test.ts` findMany | Stale spy — impl includes `team` select | Update expected `include` |

### Frontend (was 10 fail → **105/105 PASS**)

| Test | Verdict | Action |
|------|---------|--------|
| `capabilities-ui` Google message | Genuine gap — `signInWithGoogle` ignored capability reason | Gate on `fetchCapabilities` / reason |
| `dashboard-folder-shell` | Stale — UI uses `FolderCard`, not toggle | Match current cards |
| `editor-save-status-wiring` | Stale — `statusText` is a live override | Assert override still present |
| `editor-shell-chrome` | Stale — no “Toggle Sidebar” in current header | Assert Dashboard + Share |
| `move-survey-associations` | Genuine gap — drag ignored `targetFolderId` / associations | Fix `updateSurveyOrder` + update assertions |
| `recordings-layout` | Stale mock (camelCase) + crash on missing format | Snake_case mock; defensive `file_format` |
| `survey-entry-exit-pages` (×3) | Fake disabled Continue was bad UX; editor is inputs | Fix `ThankYouPage`; assert input `value=` |
| `type-mappers` | Stale expected object | Include recording/team/order fields |

### Suite totals after Phase 5A

| Suite | Result |
|-------|--------|
| Backend `npm --prefix server test` | **28 files, 78/78 passed** |
| Frontend `npm test` | **48 files, 105/105 passed** |

---

## 3. Production architecture recommendations

| Layer | Recommendation |
|-------|----------------|
| Frontend | **Vercel** (Vite SPA). `vercel.json` rewrites → `index.html`. Build-time `VITE_API_URL=https://API_HOST/api`. |
| Backend | **Separate Node host** (Railway / Render / Fly.io / VPS / Docker). Long-lived process; not Vercel serverless. |
| Database | **Managed MySQL 8** (RDS, Cloud SQL, PlanetScale-compatible MySQL, etc.). API-only network access. Prefer TLS (`sslaccept=strict` / provider SSL params in `DATABASE_URL`). |
| Uploads | Today: local disk via `UPLOADS_DIR`. Production: **persistent volume** on a **single** API instance, or follow-up **S3/R2/GCS**. Ephemeral disks lose avatars/recordings. |
| Email | Optional SMTP (`SMTP_*`). Password-reset capability follows SMTP / `PASSWORD_RESET_ENABLED`. |
| Auth | Strong `JWT_SECRET` (≥32 chars, non-placeholder) enforced in production config. |
| CORS | `FRONTEND_URL` + `ALLOWED_ORIGINS` must list exact Vercel origin(s). |
| Health | `GET /health`, `GET /api/system/capabilities`. |
| Pooling | Prisma MariaDB adapter — size connection limits to managed MySQL max connections; avoid unbounded multi-instance without pooler. |

### Required hosting / services

1. Vercel project (frontend only)  
2. Node/Express host with persistent disk or object storage  
3. Managed MySQL 8  
4. SMTP provider (if password reset / mail features needed)  
5. Secrets store for `DATABASE_URL`, `JWT_SECRET`, SMTP  

---

## 4. Deployment preparation (do not execute yet)

See also [`docs/DEPLOYMENT.md`](./DEPLOYMENT.md) (expanded checklist).

### Frontend env

```env
VITE_API_URL=https://YOUR_API_HOST/api
```

### Backend env

```env
NODE_ENV=production
PORT=3001
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DB?sslaccept=strict
JWT_SECRET=<random ≥32 chars>
FRONTEND_URL=https://your-app.vercel.app
ALLOWED_ORIGINS=https://your-app.vercel.app
UPLOADS_DIR=/data/uploads
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
PASSWORD_RESET_ENABLED=   # optional override
```

Never commit real secrets. Never put DB/JWT/SMTP in Vercel frontend env.

### MySQL provisioning

- MySQL 8.x empty database (or approved dump — not this phase)
- User with DML + DDL for migrate deploy
- TLS if required by provider
- Network allowlist: API host only

### Build / start

```bash
# Frontend
npm ci && npm run build          # output: dist/

# Backend
cd server && npm ci
npx prisma generate
npx prisma migrate deploy
npm run build   # if using tsc dist
NODE_ENV=production node dist/index.js
```

### Migration procedure

1. Backup managed DB (provider snapshot)  
2. Set `DATABASE_URL` on API host  
3. `npx prisma migrate deploy` against **empty or known** schema  
4. Smoke `GET /health`  
5. Do **not** restore empty `backup.sql`

### Sequence & rollback

1. Provision MySQL → migrate  
2. Deploy API → verify health/CORS  
3. Deploy Vercel with `VITE_API_URL`  
4. Smoke: register/login, create/publish, public submit, Answers  

**Rollback:** revert Vercel deployment; redeploy previous API image/commit; restore DB snapshot if migrate was destructive (this init migration is additive on empty DB).

---

## 5. Files changed (Phase 5A focus)

| Path | Reason |
|------|--------|
| `src/hooks/survey/useSurveyResponseLogic.ts` | Fix Preparing… race |
| `tests/use-survey-response-session.test.ts` | Regression |
| `src/features/survey-editor/components/ThankYouPage.tsx` | No fake disabled Continue |
| `src/features/survey-editor/components/RecordingManagement.tsx` | Safe file format display |
| `src/providers/auth/authService.ts` | Capability-gated Google sign-in message |
| `src/hooks/useSurveyData.ts` | Drag folder target + associations flags |
| `src/hooks/survey/useMutateSurvey.ts` | Accept `skipInvalidation` / `includeAssociations` |
| `server/tests/auth.security.test.ts` | Mock `user.count` |
| `server/tests/capabilities.test.ts` | Password-reset expectation |
| `server/tests/surveys.ownership.test.ts` | `include.team` expectation |
| `tests/*.test.*` (listed above) | Align with correct implementation |
| `docs/DEPLOYMENT.md`, `docs/PHASE5A_REPORT.md` | Architecture + checklist |

Prior Phase 2A–4 MySQL work remains intact (schema, migrations, archive, adapter, scripts).

### Git diff summary (workstream vs HEAD)

Roughly **38 modified tracked files** plus untracked `docs/`, MySQL migration, archive, scripts, `vercel.json`, and the new session regression test. No secrets committed (local `server/.env` stays gitignored).

---

## 6. Remaining blockers before production

1. **Explicit approval** to leave Phase 5A and deploy.  
2. Provision managed MySQL + API host + Vercel project.  
3. Real secrets (JWT, DB URL, SMTP) via host secret managers.  
4. Upload strategy: volume vs object storage for multi-instance.  
5. Optional: non-empty MySQL dump if migrating existing data (`backup.sql` still empty).  
6. Auth rate-limit windows can block rapid local re-login (expected; not a deploy blocker).

---

## 7. Stop

Phase 5A stabilization is **complete**. Waiting for approval before any deployment.
