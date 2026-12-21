# Staging Readiness Plan

Date: 2026-12-21 · **No staging environment exists. Nothing was created, deployed or changed. No staging test is claimed.**

## 1. Investigation (read-only)

| Looked at | Finding |
|---|---|
| `vercel.json`, `.vercel/project.json`, `server/.vercel/project.json` | one linked Vercel project: `open-survey-builder` (production). `vercel.json` rewrites `/api/*`, `/health`, `/uploads/*` to the **production** Railway host (`api-production-ea2740da…`) — a preview build made from this file would talk to production |
| `server/railway.toml` | one Dockerfile service, restart `ON_FAILURE` ×5; no environment split |
| Docs (`DEPLOYMENT.md`, `PRODUCTION_DEPLOYMENT_STATUS.md`, `FINAL_DATABASE_VERIFICATION.md`) | the word "staging" appears only as "run `migrate deploy` against a disposable/staging DATABASE_URL" |
| `docker-compose.yml` | local MySQL 8 + Mailpit + backend + frontend for developer machines — not a hosted staging |
| `.github/` | absent (no CI) |
| Env files | `.env*` git-ignored; names only are in `.env.example` |

Conclusion: **staging does not exist** (no frontend URL, no backend URL, no isolated MySQL, no staging uploads volume, no CORS entry).

## 2. Infrastructure list (to be created **after approval**)

| # | Component | Requirement |
|---|---|---|
| 1 | Railway **environment** `staging` (same project) or a separate project | own service for the API built from `server/Dockerfile` |
| 2 | Railway **MySQL** for staging | **separate instance**; empty; never restored from production without written approval; `prisma migrate deploy` creates the schema |
| 3 | Persistent volume for staging API | mounted at `/data/uploads`, separate from production |
| 4 | Vercel **Preview/branch deployment** (or a second Vercel project) | its own `vercel.json` rewrite target → staging API (the committed `vercel.json` currently points to production — a staging copy or `VERCEL_ENV`-aware rewrite is required) |
| 5 | Staging public hostnames | e.g. `staging-api…railway.app`, `…-staging.vercel.app` |
| 6 | Staging SMTP sink | none, or a Mailpit/Mailtrap — **never** the production SMTP account |
| 7 | Seed data | fictional accounts/surveys only (re-use `scripts/demo` generators) |

## 3. Environment configuration checklist

| Side | Variable | Staging value rule |
|---|---|---|
| API | `NODE_ENV` | `production` (staging must run the production code path) |
| API | `DATABASE_URL` | **staging MySQL only** — verify the host differs from production before the first start |
| API | `JWT_SECRET` | new random ≥ 32 chars, **different from production** (tokens must not cross environments) |
| API | `FRONTEND_URL`, `ALLOWED_ORIGINS` | the staging Vercel origin only. Note F-12: `config.ts` always appends the production Vercel origin in production mode — remove the default or accept it knowingly |
| API | `UPLOADS_DIR` | `/data/uploads` (staging volume) |
| API | `SMTP_*`, `PASSWORD_RESET_ENABLED` | sink or unset |
| API | `SERVER_ANSWER_VALIDATION` | `monitor` first, then `enforce` |
| Frontend | `VITE_API_URL` | unset (same-origin `/api` through the staging rewrite) |
| Both | secrets | stored only in the platform secret store; never committed or printed |

## 4. Database isolation plan

1. New MySQL instance with its own credentials; the staging API gets only that `DATABASE_URL`.
2. Pre-flight assertion in the runbook: the staging DB host/name must differ from production's (read from the platform UI, not printed in logs).
3. Schema via `prisma migrate deploy` (2 existing migrations; Phase 4 adds none).
4. Data: fictional seed only. Any production-derived data requires explicit approval and anonymisation.
5. Staging credentials are never usable against production (separate users, separate network rules).

## 5. Deployment order (staging, then production)

1. Create staging DB + volume + API service (approval needed).
2. Deploy API (`SERVER_ANSWER_VALIDATION=monitor`), check `/health`, `/api/health`, capabilities.
3. Deploy frontend preview pointing to the staging API.
4. Run the staging test plan (below), including the **old-frontend vs new-API** and **new-frontend vs old-API** pairs if possible.
5. Switch API to `enforce`, rerun validation probes.
6. Only then plan the production release (`DEPLOYMENT_AND_ROLLBACK_PLAN.md`).

## 6. Staging test plan (not yet run)

* Phase 3 BLOCKED checks 1–7 with a staging login.
* `evidence/server_validation_probe.py` against the staging flow survey (adjust `BASE`/`CODE`).
* Rate-limit behaviour behind the Vercel rewrite: which client IP does Express see (F-08)? Do 40 anonymous requests from different networks share one bucket?
* Uploads persistence: upload, redeploy the API, fetch the file again.
* CORS: respondent from the staging origin and a rejected foreign origin.
* Health/readiness, cold-start time, log review for secrets.
* Mobile 390 and desktop 1440 passes of respondent and Answers screens.

## 7. Dependencies / blockers

| Blocker | Owner |
|---|---|
| Approval to create staging infrastructure (rule 14) | user |
| Railway + Vercel access for the person creating it | user |
| Decision on F-08 (rate limits), F-12 (default production origin) | user |
| A signed-in account to close Phase 3 checks | user |
| Production read-only data (SQL in the compatibility audit) | user |

## 8. Rollback plan for staging

Staging is disposable: delete the preview deployment, the staging service/volume/MySQL. No production resource is touched by creating or removing it.
