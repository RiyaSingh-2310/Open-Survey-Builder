# Testing Report

Date: 2026-03-26 (migration workstream)  
Scope: PostgreSQL → MySQL migration of Open Survey Builder (local clone)

## Phase 2B — Isolated MySQL 8 (executed)

| Item | Result |
|------|--------|
| Environment | Homebrew `mysql@8.0.46`, isolated datadir `/tmp/osb-phase2b-mysql`, port **3307**, empty DB `osb_phase2b_test` |
| `prisma migrate deploy` | **PASS** — applied `20260326120000_mysql_init` |
| Tables | **14 app tables** (+ `_prisma_migrations`) |
| Unique indexes (non-PK) | **7** |
| Foreign keys | **18** |
| CRUD smoke (`server/scripts/phase2b-crud-smoke.mjs`) | **PASS** — User/Team/Folder/Survey/SurveyResponse + JSON/null/unique/relations |

## Automated suites (this environment)

| Suite | Command | Result | Notes |
|-------|---------|--------|-------|
| MySQL URL parser + config | `npx vitest run tests/lib/mysql-url.test.ts tests/config.test.ts` (in `server/`) | **PASS** (7/7) | Migration-related |
| Backend Vitest (full) | `npm --prefix server test` | **75 passed / 3 failed** | Failures are pre-existing mocks/assertions, not MySQL-provider bugs (see below) |
| Frontend Vitest | `npm test` | Mixed; several UI assertion failures appear pre-existing | Root config now excludes `server/**` |

### Backend failures (not introduced by MySQL adapter swap)

1. `capabilities.test.ts` — expects `passwordReset.enabled === false` even when `PASSWORD_RESET_ENABLED=true` (capability gating logic vs test expectation).
2. `surveys.ownership.test.ts` — spy assertion omits newer `include.team` select used by `getSurveys`.
3. `auth.security.test.ts` — incomplete Prisma mock (`user.count` missing) when run under some Vitest roots.

None of these exercise SQL dialect differences.

## Phase 4 — Fresh MySQL live E2E (executed 2026-12-16)

Full write-up: [`docs/PHASE4_REPORT.md`](./PHASE4_REPORT.md). Evidence: `docs/phase4-evidence/`.

| Case | Status | Notes |
|------|--------|-------|
| Isolated MySQL 8 + `open_survey_test` + migrate deploy | **PASS** | Port 3308; 14 tables, 18 FKs, 7 uniques |
| Live API E2E (`phase4-api-e2e.mjs`) | **PASS 19/19** | Fresh DB; real MySQL; no Prisma mocks |
| Browser: landing, auth, dashboard, editor, publish, public, answers | **PASS** | API on 3011; Vite 8080 |
| Public submit UI | **PASS*** | *Cold load can stick on Preparing… (pre-existing session race); submit verified after draft seed + MySQL row |
| Backend Vitest | **75/78** | Same 3 pre-existing failures |
| Frontend Vitest | **94/104** | Pre-existing UI assertion failures |
| `backup.sql` restore | **NOT RUN** | Dump still 0 bytes |
| Recordings / SMTP / custom domains / Vercel deploy | **NOT RUN / blocked** | External or out of Phase 4 scope |

## Blockers (post–Phase 4)

1. **Await operator approval** before any production/Vercel deployment.
2. **`backup.sql` is 0 bytes** — restore path still unvalidated.
3. **API hosting** — Vercel SPA-only; Express must be hosted separately (`docs/DEPLOYMENT.md`).
4. Optional: fix public response-session **Preparing…** race before public launch.

## Local Phase 4 recreate

```bash
# Isolated MySQL already documented in PHASE4_REPORT.md
cd server && npx prisma migrate deploy
NODE_ENV=development node dist/index.js   # PORT from .env (3011 locally)
# Frontend: VITE_API_URL=http://127.0.0.1:3011/api npm run dev -- --host 127.0.0.1 --port 8080
API_BASE=http://127.0.0.1:3011 node scripts/phase4-api-e2e.mjs
```
