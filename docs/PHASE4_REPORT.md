# Phase 4 — Fresh MySQL Application Setup & End-to-End Testing

**Date:** 2026-12-16  
**Scope:** Fresh local MySQL 8 install (`open_survey_test`) + live API + browser E2E. No production/Vercel deploy. No `backup.sql` restore. No mock seed.

**Status:** Phase 4 complete. **Stopped — awaiting approval before deployment.**

---

## 1. MySQL database verification

| Item | Result |
|------|--------|
| Engine | Homebrew `mysql@8.0.46` |
| Isolation | Datadir `/tmp/osb-phase4-mysql`, bind `127.0.0.1`, port **3308**, socket `/tmp/osb-phase4-mysql.sock` |
| Database | Empty `open_survey_test` (created for Phase 4 only) |
| Credentials | Env-only via gitignored `server/.env` (`DATABASE_URL=mysql://osb_app:***@127.0.0.1:3308/open_survey_test`) |
| `prisma generate` | PASS |
| `prisma migrate deploy` | PASS — applied `20260326120000_mysql_init` |
| App tables | **14** (+ `_prisma_migrations` = 15) |
| Foreign keys | **18** |
| Unique constraints | **7** |
| Index rows (`information_schema.statistics`) | **40** |
| App connect | `GET /health` → `{"status":"ok"}` on API port **3011** |

**Tables:** User, Team, TeamMember, TeamInvitation, Folder, Survey, SurveyRevision, SurveyResponse, SurveyInsightEvent, QuestionRecording, ResponseDeletion, CustomDomain, DomainRoute, PasswordResetToken, `_prisma_migrations`.

**Post-E2E row counts (local test data only):** users=3, surveys=2, responses=2, teams=1.

---

## 2. API endpoint test report (real MySQL, no Prisma mocks)

Script: `server/scripts/phase4-api-e2e.mjs`  
Target: `API_BASE=http://127.0.0.1:3011` against fresh DB.

### Fresh-DB run — **19/19 PASS** (`PHASE4_API_E2E_PASS`)

| # | Case | Result |
|---|------|--------|
| 1 | `GET /health` | PASS |
| 2 | First-user registration → admin / approved | PASS |
| 3 | Admin login + JWT | PASS |
| 4 | Second-user pending registration | PASS |
| 5 | Pending user login rejected (403) | PASS |
| 6 | Admin list pending users | PASS |
| 7 | Admin approve pending user | PASS |
| 8 | Approved user login | PASS |
| 9 | Create survey | PASS |
| 10 | Read survey | PASS |
| 11 | Update survey | PASS |
| 12 | Publish survey | PASS |
| 13 | Public survey access | PASS |
| 14 | Public response submission | PASS |
| 15 | List responses (owner) | PASS |
| 16 | Create team | PASS |
| 17 | List team members | PASS |
| 18 | Ownership restriction (non-owner update → 403) | PASS |
| 19 | Delete survey | PASS |

### Re-run note (not a MySQL regression)

A second script run on the **already-populated** DB failed expectedly: first user is no longer admin, and auth endpoints returned **429** (rate limit). Fresh-DB 19/19 remains the authoritative result.

---

## 3. Frontend browser E2E report

Stack: Vite `http://127.0.0.1:8080` with `VITE_API_URL=http://127.0.0.1:3011/api`.  
Admin used in UI: `admin.phase4.1797405004372@example.test`.

| Flow | Result | Evidence / notes |
|------|--------|------------------|
| Landing page | **PASS** | Loads at `/` |
| Registration / login | **PASS** | Session verified; dashboard shows Admin badge |
| Admin dashboard | **PASS** | Surveys listed; Admin tag visible |
| Survey creation + editor | **PASS** | Untitled Survey + Browser Public Survey; editor Saved |
| Question management | **PASS** | Question `Hello?` present in editor |
| Survey preview / publishing | **PASS** | Published; public code `oI57qn7S1hg` |
| Public survey page | **PASS** | `/p/oI57qn7S1hg` shows title + question |
| Public response submission | **PASS*** | Submit → `POST /api/surveys/respond` **201**; MySQL row `status=submitted` with answer text |
| Dashboard response viewing | **PASS** | Answers → Summary “1 total”; Submissions “1 of 1 responses” |
| Responsive layouts | **PASS (smoke)** | Dashboard usable at ~390×844 emulation; existing shell preserved |

\*Cold public load can stick on **Preparing…** because `useSurveyResponseLogic` puts `isStartingSession` in the effect dependency array (pre-existing race: session POST returns 201 but UI never stores token). Workaround used for E2E: seed `localStorage` draft then reload → **Submit Response** enabled → submit succeeded. Not introduced by MySQL migration.

Screenshots: `docs/phase4-evidence/*.png` (landing/login/editor/public/answers/submissions/dashboard).

### Console / network

- Public survey GET 200; response-session POST 201; respond POST 201.
- No MySQL-related console failures observed during tested flows.
- Auth profile 200 while logged in.

---

## 4. Automated unit suites

| Suite | Result | Classification |
|-------|--------|----------------|
| Backend `npm --prefix server test` | **75 passed / 3 failed** (28 files) | **Pre-existing** (same trio as Phase 2B/3C report) |
| Frontend `npm test` | **94 passed / 10 failed** (47 files) | **Pre-existing** UI/assertion drift; not MySQL dialect |

### Backend failures (unchanged vs earlier phases)

1. `auth.security.test.ts` — incomplete Prisma mock → 500 instead of 201  
2. `capabilities.test.ts` — expects `passwordReset.enabled === false` while env enables it  
3. `surveys.ownership.test.ts` — spy omits newer `include.team`

### Frontend failures (pre-existing; not caused by Phase 4)

- `capabilities-ui.test.tsx`, `dashboard-folder-shell.test.tsx`, `editor-save-status-wiring.test.ts`, `editor-shell-chrome.test.tsx`, `move-survey-associations.test.ts`, `recordings-layout.test.tsx`, `survey-entry-exit-pages.test.tsx` (×3), `type-mappers.test.ts`  
- `type-mappers.ts` Phase work only changed JSONB→JSON comments; assertion mismatch is stale expected object vs richer mapper output.

**No new MySQL-specific unit failures introduced in Phase 4.**

---

## 5. Files changed (migration workstream; Phase 4 preserved 2A/2B/3A/3C)

### Runtime / config (MySQL path)

| Path | Why |
|------|-----|
| `server/prisma/schema.prisma` | `provider = "mysql"`, Text/JSON types |
| `server/prisma/migrations/20260326120000_mysql_init/` | Fresh MySQL init migration |
| `server/prisma/migration_lock.toml` | `provider = "mysql"` |
| `server/prisma/migrations_postgres_archive/` | Archived Postgres SQL (untouched archive) |
| `server/src/prisma.ts` + `server/src/lib/mysql-url.ts` | MariaDB adapter + URL parsing |
| `server/scripts/mysql-url.mjs`, `phase2b-crud-smoke.mjs`, `phase4-api-e2e.mjs`, `restore-mysql.sh` | Smoke/E2E/restore helpers |
| `docker-compose.yml`, `.env.example`, `server/.env.example` | MySQL 8 local config via env |
| `vite.config.ts` | Dev proxy / API base (local **3011** to avoid occupied 3001) |
| `vercel.json`, `docs/*` | SPA hosting notes + migration docs |
| `package.json` / `vitest.config.ts` / server packages | Test scripts; Prisma 7.10.1 + adapter-mariadb |

### Explicitly not modified

- MIT `LICENSE`
- Postgres migration archive contents (preserved as archive)
- Controllers / business logic redesign
- Frontend visual redesign

### Local-only (gitignored)

- `server/.env` — Phase 4 credentials + `PORT=3011`

---

## 6. Incomplete / externally dependent (honest)

| Item | Status |
|------|--------|
| `backup.sql` restore | **Not run** — dump still empty (Phase 3A) |
| SMTP / password-reset email | **Not tested** — optional; needs real SMTP |
| Media recordings upload | **Not E2E tested** |
| Custom domains API | Controller historically unmounted; not claimed |
| CSV export download | Button visible; file download not asserted |
| Production / Vercel deploy | **Not done** — stopped per approval gate |
| Google auth / payments / reCAPTCHA | Capability flags; not claimed working |

---

## 7. Remaining blockers before production deploy

1. Operator approval to leave Phase 4 and deploy.  
2. Real MySQL credentials + hosting for API (Vercel is SPA-only).  
3. Provide a non-empty MySQL dump if restore of existing data is required.  
4. Decide whether to fix pre-existing public-session **Preparing…** race before public launch.  
5. Optionally clear pre-existing unit test failures (unrelated to MySQL).

---

## 8. Stop condition

Phase 4 local MySQL setup + API E2E + browser E2E + unit regression reporting is **complete**.  
**No production or Vercel deployment performed.** Waiting for explicit approval for the next phase.
