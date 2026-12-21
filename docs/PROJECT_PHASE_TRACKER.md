# Project Phase Tracker — Open Survey Builder

Central, permanent progress record. **Update this file at the end of every phase; do not create another tracker.**
Only verified facts are recorded. A phase is never marked production-complete because local tests passed.

Status labels: `NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` · `TESTED LOCALLY` · `PARTIALLY COMPLETE` · `BLOCKED` · `READY FOR STAGING` · `READY FOR PRODUCTION` · `DEPLOYED`

Last updated: 2026-12-21 (Phase 5 working session; project NOT complete — blocked at owner-input and approval gates). Repository state: **nothing from Phases 0–4 is committed, pushed or deployed**; git `HEAD` is still `72b8fd0` (identical to `origin/main`), all work is uncommitted in the working tree (see `docs/FINAL_PROJECT_RELEASE/COMMIT_PLAN.md`). **No staging environment exists.** Production was not touched.

## Overview

| Phase | Name | Status | Local | Staging | Production |
|---|---|---|---|---|---|
| 0 | Feature Discovery & Existing System Audit | **Completed locally** | Completed (discovery only) | none exists | No change (read-only probes) |
| 1 | Demo Survey & Core Respondent Experience | **Tested locally** | Completed | none exists | Demo **survey data** created via API; **code not deployed** |
| 2 | Advanced Logic, Branching, Termination & Randomization | **Tested locally** | Implemented + tested | none exists | NOT DEPLOYED |
| 3 | Integration, Compatibility & Edge-Case Hardening | **Partially complete** (signed-in browser checks BLOCKED — owner sign-in needed) | Implemented + tested | none exists | NOT DEPLOYED |
| 4 | Staging, Security, Full QA & Release Readiness | **Partially complete** — security findings F-06/08/09/10/11/12/13/17/20/21 closed locally in Phase 5; staging and production compatibility BLOCKED | Implemented + tested | BLOCKED — needs approval | NOT DEPLOYED |
| 5 | Complete Project Closure & Controlled Production Release | **In progress** — local work done; BLOCKED at: owner sign-in, production data, staging approval, deployment approval | Tested locally (server 195/195, frontend 313/315) | BLOCKED — not created | NOT DEPLOYED |

---

## Phase 0 — Feature Discovery & Existing System Audit
- **Objective:** find out what the existing builder really supports (local vs production), without changing anything.
- **Features implemented:** none (discovery only; no application source modified).
- **Features tested:** 36 insertable blocks inspected in a browser; local vs production frontend/backend comparison; API and database flow traced.
- **Test results:** 26 PASS rows in the feature inventory; gaps identified (no NPS, randomization, termination, branching; automation / hidden / calculated fields UI-only).
- **Remaining work:** none for Phase 0. Open items it raised are handled in later phases (production backend commit and schema remain unverifiable from the repo).
- **Documentation:** `docs/FEATURE_DISCOVERY_PHASE_0/` (`PHASE_0_SUMMARY.md`, `PHASE_0_MASTER_DISCOVERY.md`, `SURVEY_BUILDER_FEATURE_INVENTORY.md`, …, `PHASE_0_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_DISCOVERY_PHASE_0/screenshots/`
- **Pending checks:** none.
- **Local status:** TESTED LOCALLY. **Staging status:** n/a. **Production status:** unchanged (read-only probes only).
- **Dependencies / blockers:** production authenticated UI was not inspected (no credentials).

## Phase 1 — Demo Survey & Core Respondent Experience
- **Objective:** one comprehensive demo survey, progress bar under the subtitle, Previous/Next at opposite edges, per-page validation, themed date/time pickers, explicit editor persistence.
- **Features implemented (local working tree):** demo survey (42 blocks, 5 pages, 8 logic rules) built through the real REST API; per-page validation; completion blocking; numeric logic operators; hidden-field helpers; themed date / time / date-range pickers; progress/navigation layout.
- **Features tested:** real browser desktop + mobile, real API and MySQL; editor save/reload.
- **Test results:** frontend suite at the end of Phase 1: 181 passed / 2 failed (both pre-existing). New tests: `tests/phase1-demo-logic.test.ts` (3), `tests/date-time-pickers.test.tsx` (12).
- **Remaining work:** deployment of the Phase 1 code (production still renders the old build: no per-page validation, native date inputs).
- **Documentation:** `docs/FEATURE_DEMO_SURVEY_PHASE_1/PHASE_1_SUMMARY.md`, `PHASE_1_VISUAL_GUIDE.html`
- **Screenshots:** `docs/FEATURE_DEMO_SURVEY_PHASE_1/screenshots/`
- **Pending checks:** none at the time; Phase 4 re-ran the suites (no regression) and checked the demo survey's JSON offline against the new server validator (accepted).
- **Local status:** TESTED LOCALLY (local demo survey public code `MfoLpX81UXg`). **Staging status:** none exists.
- **Production status:** a demo survey (public code `1RgQho2o36k`) was created on production through the application API during Phase 1; the Phase 1 **code is not deployed**.
- **Dependencies / blockers:** explicit approval required for any deployment.

## Phase 2 — Advanced Logic, Branching, Termination & Randomization
- **Objective:** real termination, forward skip logic, AND/OR + groups, new actions, randomization, NPS question.
- **Features implemented:** termination (end screen, `terminated` status, server verification), skip to page / question, 10 operators, groups, seeded randomization with fixed items, NPS question + analytics, editor panels with validation. No Prisma migration.
- **Features tested:** see `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/PHASE_2_SUMMARY.md` §5 (browser desktop + mobile, real API/DB).
- **Test results at end of Phase 2:** 53 new frontend + 6 new server tests PASS; full suites: frontend 234 pass / 2 fail, server 113 pass / 1 fail (all 3 failures pre-existing). Items left NOT TESTED in Phase 2 (NPS passive/required follow-up in a browser, two-respondent randomization, export/automation handling of terminated rows, legacy `jump_to_page` impact) are the scope of Phase 3.
- **Remaining work:** Phase 3 follow-ups; commit/review of the combined working tree.
- **Documentation:** `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/` (6 Markdown docs + `PHASE_2_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/screenshots/` (16 images)
- **Pending checks:** none (follow-ups were closed in Phase 3).
- **Local status:** TESTED LOCALLY (test survey public code `boQ2HbcHDRs`). **Staging status:** none exists. **Production status:** NOT DEPLOYED.
- **Dependencies / blockers:** Phase 3 findings; explicit approval for any production work.

## Phase 3 — Integration, Compatibility & Edge-Case Hardening
- **Objective:** make Phase 1–2 capabilities consistent across editor, respondent flow, Answers/Submissions, analytics, CSV export, notifications / automations, legacy surveys, API and DB.
- **Status:** PARTIALLY COMPLETE — TESTED LOCALLY (the signed-in browser checks are BLOCKED, see below).
- **Features implemented (consistency fixes only, no new feature):** terminated responses handled in Summary / Submissions / CSV / insights drop-off / bulk delete; “screened out” count and terminated-only empty state; “last received” fix; CSV hardening (escaping, formula-injection guard, NPS summary rows); optional `form_terminate` insight event; editor warning for jump / terminate rules without conditions; client↔server termination parity test. No Prisma migration.
- **Features tested (executed):** legacy rule shapes and no-logic surveys (unit); NPS categories 0/6/7/8/9/10 with required and optional follow-ups in a real browser + DB; NPS-A = 20 and NPS-B = 0 computed by the real app functions on the stored rows; required follow-up blocks Next; randomization in two isolated browsers (different orders, stable after refresh, fixed items kept); skip to question, numeric / choice termination, refresh after termination; real-API tamper / replay / duplicate checks (403 / 422 / 400); 390 px mobile for NPS, randomization and termination.
- **Test results:** 86 new tests (72 frontend + 14 server) PASS. Full suites: frontend 306 pass / 2 fail, server 127 pass / 1 fail — all 3 failures pre-existing (`question-inline-editor`, `responses-layout`, server `config.test.ts`). `tsc` frontend 99 errors (pre-existing, unchanged), server 0. eslint 68 problems pre-existing; none in Phase 3 files. Builds succeed.
- **Remaining work / BLOCKED:** signed-in browser verification of the Answers tab (counters, NPS card, Submissions status, filters / sort / pagination / empty states), real CSV download and NPS edit → save → reload in the editor — the browser session was lost and no credentials are available (BLOCKED, needs the user to sign in). Server does not enforce required fields for skipped pages (documented). Webhook / automation execution does not exist (documented). Production surveys with legacy `jump_to_page` rules cannot be checked from the repo.
- **Documentation:** `docs/FEATURE_INTEGRATION_PHASE_3/` (`PHASE_3_MASTER_PLAN.md`, `LEGACY_COMPATIBILITY_AUDIT.md`, `EXPORT_AND_AUTOMATION_AUDIT.md`, `NPS_AND_RANDOMIZATION_TEST_REPORT.md`, `INTEGRATION_TEST_REPORT.md`, `PHASE_3_SUMMARY.md`, `PHASE_3_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_INTEGRATION_PHASE_3/screenshots/` (6 images)
- **Pending checks (still BLOCKED after Phase 4 — no signed-in session):** Answers tab desktop + 390 px; real CSV download/contents/NPS summary; NPS edit → save → reload; jump/terminate rule warning visibility; Summary/Submissions counts; terminated rows/status; bulk delete with disposable data. See `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_3_CLOSURE_REPORT.md`. **Phase 3 is not marked complete.**
- **Phase 4 follow-up on a Phase 3 limitation:** "server does not enforce required fields for skipped pages" is now **fixed** (server-side validation, see Phase 4).
- **Phase 5 update:** the 5 signed-in checks are still BLOCKED (no session in the browser; owner must sign in). Back / Forward, NPS respondent and mobile checks listed in Phase 4 as missing were executed in Phase 5. **Phase 3 remains PARTIALLY COMPLETE.**
- **Local status:** TESTED LOCALLY / PARTIALLY COMPLETE. **Staging status:** none exists. **Production status:** NOT DEPLOYED; production database not accessed; nothing committed or pushed.
- **Dependencies / blockers:** user sign-in for the BLOCKED browser checks; explicit approval for any commit / deployment. Deploy the server before the frontend (the new `form_terminate` event is rejected with 400 by an old server; harmless but loses drop-off accuracy).

## Phase 4 — Staging, Security, Full QA & Release Readiness
- **Objective:** close Phase 3 blocked checks, harden the server, run full regression, audit security / configuration / production compatibility, prepare staging, decide release readiness.
- **Status:** IN PROGRESS (work finished 2026-12-21, awaiting review and approval). **Release decision: PARTIALLY READY.** Not READY FOR STAGING/PRODUCTION because mandatory items are blocked (below).
- **Features implemented:** server-side validation of final submissions (required, hidden, skipped-page, formats, `disable_completion`, duplicates, unknown ids, malformed shapes) with rollout flag `SERVER_ANSWER_VALIDATION=enforce|monitor|off`; 400 instead of 500 for malformed ids; auth middleware accepts only user JWTs; public survey payload no longer exposes `userId`, `teamId`, `notifications`, `automationRules`, `retention`; rate-limit map eviction; CORS allows `x-response-session-token`. No schema/migration change. No UI change.
- **Features tested (executed):** real-API probe of 34 cases before and after the change (`evidence/`); 46 new automated tests (server 39, frontend 7 incl. a 500-case client/server parity fuzz, mutation-checked); real browser respondent flow desktop 1440×900 and mobile 390×844 (validation, progress, hidden-required, skip, termination, refresh-restore, submit, retry after a 429); offline replay of the 42-question demo survey through the new validator.
- **Test results:** frontend 313 pass / 2 fail (baseline 306 / 2), server 166 pass / 1 fail (baseline 127 / 1) — the 3 failures are the pre-existing ones; frontend `tsc` 99 (unchanged), server `tsc` 0, ESLint 68 (unchanged), both builds OK. No new regressions.
- **Pending checks / BLOCKED:** the 7 Phase 3 signed-in checks; editor browser regression; Answers/analytics/CSV/bulk-delete in a browser; production data compatibility (no read-only access); staging tests (no staging); browser Back-button test; NPS respondent screens not re-run in the Phase 4 browser (verified in Phase 3).
- **Open decisions / findings:** F-08 public rate limit 30 req / 5 min / IP is too tight for shared networks and may key on the proxy IP; F-12 default production origin is always CORS-allowed; F-06 CSP/HSTS; F-09 in-memory limiter; F-10 `server/debug_token.js`; F-13 stale `config.test.ts` expectation. Details in `SERVER_VALIDATION_AND_SECURITY_AUDIT.md`.
- **Documentation:** `docs/FEATURE_RELEASE_READINESS_PHASE_4/` (`PHASE_4_MASTER_PLAN.md`, `PHASE_3_CLOSURE_REPORT.md`, `SERVER_VALIDATION_AND_SECURITY_AUDIT.md`, `FULL_REGRESSION_TEST_REPORT.md`, `PRODUCTION_COMPATIBILITY_AUDIT.md`, `STAGING_READINESS_PLAN.md`, `DEPLOYMENT_AND_ROLLBACK_PLAN.md`, `PHASE_4_SUMMARY.md`, `PHASE_4_VISUAL_GUIDE.html`, `evidence/`)
- **Screenshots:** `docs/FEATURE_RELEASE_READINESS_PHASE_4/screenshots/` (9 images)
- **Local status:** TESTED LOCALLY (respondent + API + automated); browser signed-in areas BLOCKED. **Staging status:** does not exist; plan prepared, nothing created. **Production status:** NOT DEPLOYED; production not accessed; compatibility BLOCKED.
- **Blockers:** user sign-in (Phase 3 checks); approval to create staging; read-only production data; decision on F-08/F-12; explicit approval to commit.
- **Phase 5 update:** F-06, F-08 (design), F-09, F-10, F-11, F-12, F-13, F-17 and new F-20 / F-21 closed locally; server tests 195 / 0; staging and production compatibility remain BLOCKED. Phase 4 → **PARTIALLY COMPLETE**.
- **Gate to mark READY FOR PRODUCTION:** all Phase 3 checks done, staging created and tested in `monitor` then `enforce`, production compatibility confirmed, F-08 resolved, rollback rehearsed, owner approval.

## Phase 5 — Complete Project Closure & Controlled Production Release
- **Objective:** close every pending Phase 0–4 item, finish testing, resolve security / compatibility issues, establish staging, deploy to production only after explicit approval, hand over.
- **Status:** IN PROGRESS (2026-12-21). **Overall project: PARTIALLY COMPLETE — not marked COMPLETED because mandatory production work is blocked.**
- **Done (evidence in `docs/FINAL_PROJECT_RELEASE/`):** consolidated pending list; F-08 rate-limit redesign from measured request cost (endpoint-specific + identity buckets, `TRUST_PROXY_HOPS`, diagnostics) — production limit unchanged; **new finding F-20 fixed (2FA challenge JWT accepted as a full session)**; F-12 env-driven CORS (staging-safe), F-06 API + `vercel.json` headers (frontend CSP report-only), F-09 limiter cap, F-10 / F-11 stray files removed after inspection, F-13 test fixed by code, F-17 `/health/ready`, F-21 public read limit; server validation re-verified over real HTTP (34 enforce + 17 monitor cases); read-only compatibility tool + verified SQL; backup / restore procedure verified on a local copy; browser Back / Forward, NPS, duplicate / tampered submission, 390 px overflow checks; frontend `tsc` 99 → 15 (type-only), ESLint 68 → 64; commit plan; staging plan with cost estimate.
- **Final local test counts:** server **195 pass / 0 fail** (was 166 / 1), frontend **313 pass / 2 fail** (2 stale pre-existing tests), `tsc` frontend 15 / server 0, ESLint 64, frontend and server builds pass.
- **BLOCKED / pending:** (1) Phase 3 signed-in checks and all editor / Answers / CSV / bulk-delete tests — owner must sign in at `http://localhost:8080/login`; (2) production data compatibility — owner supplies a read-only snapshot or runs `server/scripts/legacy-compat-audit.ts`; (3) staging — needs approval (≈ US$5–12 / month, `FINAL_DEPLOYMENT_REPORT.md` §2); (4) production env / backup confirmation; (5) approval to commit to a branch; (6) production deployment approval (gates in `FINAL_DEPLOYMENT_REPORT.md` §4).
- **Environment status (separate):** local **TESTED LOCALLY** · staging **BLOCKED (not created)** · production **NOT DEPLOYED**.
- **Release identifier / deployment timestamps:** none — nothing committed, pushed or deployed (git `HEAD 72b8fd0`).
- **Rollback details:** `FINAL_ROLLBACK_AND_RECOVERY_GUIDE.md` (no migration involved; behaviour switches first, Vercel promote, Railway redeploy).
- **Unresolved limitations:** `FINAL_KNOWN_LIMITATIONS.md`.
- **Documentation:** `docs/FINAL_PROJECT_RELEASE/` (`FINAL_MASTER_PROJECT_REPORT.md`, `PENDING_ITEMS_CONSOLIDATED.md`, `PHASE_0_TO_5_COMPLETE_HISTORY.md`, `FINAL_FEATURE_CATALOG.md`, `FINAL_SECURITY_AUDIT.md`, `RATE_LIMIT_DECISION.md`, `FINAL_TEST_REPORT.md`, `FINAL_PRODUCTION_COMPATIBILITY_REPORT.md`, `FINAL_DEPLOYMENT_REPORT.md`, `FINAL_ROLLBACK_AND_RECOVERY_GUIDE.md`, `FINAL_ENVIRONMENT_CONFIGURATION_GUIDE.md`, `FINAL_KNOWN_LIMITATIONS.md`, `COMMIT_PLAN.md`, `FINAL_PROJECT_HANDOVER.md`, `FINAL_VISUAL_GUIDE.html`, `evidence/`, `screenshots/`)
- **Dependencies:** the five items above; no production action is taken without explicit approval.
