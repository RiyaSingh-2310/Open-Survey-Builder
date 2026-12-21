# Environment Configuration Guide

Variable **names and requirements only** — no values. Production values must be read by the owner in Railway / Vercel; they were never read by the agent.

## 1. API (Railway / staging / local)

| Variable | Required | Production | Staging | Local |
|---|---|---|---|---|
| `DATABASE_URL` | yes | production MySQL | **separate** staging MySQL | local MySQL |
| `JWT_SECRET` | yes | ≥ 32 chars, not a placeholder (enforced) | **different** random secret | any |
| `NODE_ENV` | yes | `production` (Dockerfile) | `production` | `development` |
| `PORT` | no | platform | platform | 3011 |
| `FRONTEND_URL` | prod | exact production frontend origin | exact staging origin | `http://localhost:8080` |
| `ALLOWED_ORIGINS` / `CORS_ORIGINS` | **set explicitly** | production origin(s) only | staging origin(s) only | localhost ports merged automatically |
| `UPLOADS_DIR` (`UPLOAD_DIR`) | prod | persistent volume path (`/data/uploads`) | **own** volume | `./uploads` |
| `SERVER_ANSWER_VALIDATION` | no | `monitor` for the first deploy, then `enforce` | `monitor`, then `enforce` | default `enforce` |
| `TRUST_PROXY_HOPS` | no | default `1`; change only after the staging check | as measured | – |
| `RATE_LIMIT_DIAGNOSTICS` | no | **off** | `true` during the chain check | – |
| `PUBLIC_RATE_LIMIT_*_MAX` | no | defaults (see `RATE_LIMIT_DECISION.md`) | independent overrides allowed | – |
| `SMTP_*`, `PASSWORD_RESET_ENABLED` | optional | per owner | optional | Mailpit |
| `TWO_FACTOR_ENABLED` | optional | default on | default on | – |

Rules enforced by `server/src/config.ts`: `DATABASE_URL` and `JWT_SECRET` required; production rejects short / placeholder secrets; origins are normalised (`scheme://host[:port]`), wildcards and non-http(s) entries are dropped; in production the built-in legacy origin is used **only** when no origin variable is set (logs a warning).

## 2. Frontend (Vercel)

| Setting | Value |
|---|---|
| `VITE_API_URL` | **leave unset** (same-origin `/api`, rewritten by `vercel.json`) |
| `vercel.json` rewrites | currently point to the **production** API → staging needs its own config file |
| `vercel.json` headers | HSTS, nosniff, referrer policy, permissions policy, `X-Frame-Options: SAMEORIGIN` (except `/p/*`), CSP **report-only** |

## 3. Checklist the owner must confirm in the dashboards (cannot be read from the repository)

- [ ] Railway production: `ALLOWED_ORIGINS` (or `FRONTEND_URL`) contains the exact Vercel production origin → then the fallback is not needed.
- [ ] `JWT_SECRET` is ≥ 32 random characters and differs from staging / local.
- [ ] `UPLOADS_DIR` points at the mounted persistent volume; a recent file still serves after a redeploy.
- [ ] Number of API replicas = 1 (in-memory rate limiter).
- [ ] Auto-deploy settings: which branch triggers Railway / Vercel deployments (see `COMMIT_PLAN.md` §3).
- [ ] A recent database backup exists and has been restored at least once into a scratch database.
- [ ] No secret is stored in the repository, docs or screenshots (verified for the working tree in `COMMIT_PLAN.md` §1).

## 4. Isolation rules for staging

Staging must not share the production database, volume, `JWT_SECRET`, SMTP sender or rate-limit state, and its CORS list must not contain the production origin. Before the first staging start compare the **host part** of the staging and production `DATABASE_URL` (do not print the full values).
