# Final Deployment Report — Staging and Production

## 0. Status

| Environment | Status |
|---|---|
| Local | **TESTED LOCALLY** |
| Staging | **BLOCKED** — does not exist; creating it needs paid / external resources and explicit approval (§2) |
| Production | **NOT DEPLOYED.** Production was not modified, probed with load, or connected to in any way in Phase 5. Release gates are not met (§4). |

Deployment identifiers: none (nothing deployed; git `HEAD 72b8fd0`, nothing committed or pushed).

## 1. Deployment architecture (as found in the repository)

```
Browser ── https://open-survey-builder.vercel.app (Vercel, static Vite build)
              │  vercel.json rewrites  /api/*  /health  /uploads/*
              ▼
        Railway API  (server/Dockerfile → node, Express 5, Prisma)
              │  DATABASE_URL            │  UPLOADS_DIR=/data/uploads (persistent volume)
              ▼                          ▼
           MySQL 8                   avatars, branding, recordings
```

* The Dockerfile `CMD` runs `prisma migrate deploy` on every start. The release contains **no new migration**, so the command is a no-op.
* `server/railway.toml`: restart on failure, up to 5 times. No `healthcheckPath` is configured.
* No CI (`.github` does not exist).
* `vercel.json` hard-codes the production API host in its rewrites, so **every Vercel deployment (including previews) talks to production** unless a separate config is used.

## 2. Staging — exact infrastructure plan and approval request (nothing created)

Principle: staging shares **nothing** with production (database, uploads, secrets, origins, rate limits).

| Component | Plan | Notes |
|---|---|---|
| Staging DB | new MySQL 8 service **in a new Railway environment `staging`** (or a separate project) | never reuse the production `DATABASE_URL`; schema comes from `prisma migrate deploy` (fresh) and demo data from `scripts/demo/*` |
| Staging API | new service from `server/Dockerfile`, same repository, branch `release/phase-5` | own `JWT_SECRET` (≥ 32 random chars, different from production), `NODE_ENV=production`, `ALLOWED_ORIGINS=<staging frontend origin>`, `FRONTEND_URL=<same>`, `SERVER_ANSWER_VALIDATION=monitor`, `RATE_LIMIT_DIAGNOSTICS=true`, `TRUST_PROXY_HOPS` per `RATE_LIMIT_DECISION.md`, own `UPLOADS_DIR` on its **own volume** |
| Staging frontend | separate Vercel project (same repo) deployed with a staging copy of `vercel.json` whose rewrites point at the **staging** API (`vercel deploy --local-config vercel.staging.json`, file to be created once the staging API host is known) | `VITE_API_URL` unset (same-origin `/api`) |
| Health checks | `/health` (liveness) and `/api/health/ready` (DB) | |
| Test accounts | fictional, created on staging only | |

**Estimated cost** (public list prices as I know them; verify before approving): Railway usage-based — small API service + MySQL + 1 GB volume ≈ **US$5–12 / month**, possibly covered by the plan's included credit; Vercel second project on the Hobby plan ≈ **US$0** (Pro features not required). No domain purchase. Can be deleted after the release to stop all cost.

**Steps after approval:** (1) create Railway environment + MySQL + volume, (2) set variables (names in `FINAL_ENVIRONMENT_CONFIGURATION_GUIDE.md`), (3) deploy the branch, check `/health` and `/api/health/ready`, (4) create the staging Vercel project, (5) run the complete QA suite (`FINAL_TEST_REPORT.md` §3 + all editor and Answers checks) in `monitor` mode, then switch staging to `enforce` and repeat, (6) rate-limit chain check, (7) document results.

> **Approval request A — staging.** Do you approve creating the staging Railway environment (API + MySQL + volume) and a separate Vercel project, at an estimated US$5–12 / month, as described? (Nothing will be created until you answer. If you prefer, I can instead prepare a local, free "staging-like" setup, which **cannot** verify the Vercel → Railway client-IP chain.)

## 3. Production release package (to be presented again immediately before deploying)

| Item | Content |
|---|---|
| Commits | the 8 commits in `COMMIT_PLAN.md` (not created yet) → proposed identifier: PR from `release/phase-5` |
| Backend changes | server-side answer validation (`SERVER_ANSWER_VALIDATION`), termination verification, token-confusion fix (2FA challenge token), public payload minimisation, endpoint-specific rate limits, env-driven CORS, security headers, `/health/ready`, limiter memory cap |
| Frontend changes | flow engine (branching, termination, randomization), NPS question, date/time pickers, Answers / CSV changes for terminated + NPS, editor logic warnings, security headers in `vercel.json` |
| Database impact | **none** — no migration, no data change; `SurveyResponse.status = 'terminated'` is a free-text value |
| Env changes (production) | set `ALLOWED_ORIGINS` explicitly (and keep `FRONTEND_URL`); add `SERVER_ANSWER_VALIDATION=monitor` for the first deploy; later `enforce`; optional `TRUST_PROXY_HOPS` after the staging check; optional `PUBLIC_RATE_LIMIT_*` overrides |
| Order | see §5 |
| Expected downtime | Railway redeploy ≈ 1–2 min restart of the API (in-memory limiter resets); Vercel promote is instant. Deploy the API first, the frontend second |
| Backup | **not yet confirmed** — see §4 |
| Rollback | `FINAL_ROLLBACK_AND_RECOVERY_GUIDE.md` |
| Remaining risks | unverified production data compatibility, unverified production env / `ALLOWED_ORIGINS`, unverified real client IP chain, Phase 3 signed-in checks not done, 2 stale frontend tests |

## 4. Mandatory gates

| Gate | Status |
|---|---|
| Phase 3 closure (signed-in checks) | **BLOCKED** — needs owner sign-in |
| Phase 4 security findings reviewed | **Met** (`FINAL_SECURITY_AUDIT.md`) |
| Rate limit decided | **Decided in code**; rollout + real-IP check **pending staging / approval** |
| Production compatibility audited | **BLOCKED** — owner input needed |
| Staging tests passed | **BLOCKED** — staging not approved / created |
| Builds passed | **Met** (frontend + server) |
| Critical tests passed | **Met** (server 195 / 195; frontend 313 / 315, 2 stale pre-existing) |
| DB backup and restore plan verified | **PARTIAL** — procedure verified on a local copy; a production backup / restore point has not been confirmed |
| Rollback plan verified | **PARTIAL** — written; behaviour switch (`monitor`) verified locally; Vercel / Railway rollback not rehearsed |
| No unresolved critical / high security blocker in code | **Met** (see audit §4 for the two configuration checks) |
| Env vars checked | **BLOCKED** — Railway / Vercel variables are not visible from the repository |
| Upload storage checked | **BLOCKED** — production volume not accessible; local upload tests pass |
| API / frontend compatibility confirmed | **Met locally** (API-first order, no schema change) |
| Owner approval | **Not given** |

**Production deployment must not start while any BLOCKED gate remains.**

## 5. Required production order (unchanged from the Phase 5 brief)

1 verify a recoverable DB backup → 2 verify backend env → 3 deploy API with validation in `monitor` → 4 health + DB (`/api/health/ready`) → 5 auth → 6 normal submission → 7 termination → 8 NPS and branching → 9 deploy the compatible frontend → 10 verify Vercel + Railway together → 11 review the `[answer-validation:monitor]` evidence → 12 switch to `enforce` (after approval) → 13 live smoke tests → 14 logs / error rates → 15 persistent uploads → 16 existing surveys and responses still readable.
If a step fails: stop, keep logs, assess rollback, no destructive rollback without approval.

> **Approval request B — production.** Not requested yet. It will be presented with exact commit ids, env changes, backup confirmation and rollback steps once the gates above are met.
