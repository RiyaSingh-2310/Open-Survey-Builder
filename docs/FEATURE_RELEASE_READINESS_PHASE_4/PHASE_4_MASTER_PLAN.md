# Phase 4 — Master Plan: Staging, Security, Full QA & Release Readiness

Date: 2026-12-21 · Repository: `Open-Survey-Builder` (single app, no second repo) · git `HEAD` = `72b8fd0`, nothing committed, pushed or deployed.

## 1. Scope and non-negotiable rules

Phase 4 continues in the existing repository, preserves all Phase 0–3 work, creates no new application and does not redesign the UI. It does **not** touch production (database, deployments, Vercel/Railway settings), does **not** commit or push, does **not** reset or overwrite demo surveys/responses, does **not** perform destructive database operations, and does not use mock APIs or fabricated results. Anything that would modify staging infrastructure, need a database migration or change an external environment waits for explicit approval.

## 2. Starting point (read from the Phase 0–3 documents and the working tree)

| Fact | Source |
|---|---|
| ~85 changed paths, all uncommitted; `HEAD` = `origin/main` = `72b8fd0` | `git status`, Phase 0 audit |
| Production frontend = build of `72b8fd0`; production never received Phases 1–3 code | `FEATURE_DISCOVERY_PHASE_0/LOCAL_VS_PRODUCTION_AUDIT.md` |
| No schema migration needed by any phase (`SurveyResponse.status` is a free string) | Phases 2–3 |
| Phase 3 baseline: FE tests 306 pass / 2 fail, server 127 pass / 1 fail, FE `tsc` 99 errors, server `tsc` 0, ESLint 68 | Phase 3 summary |
| Phase 3 browser checks that need a signed-in session were BLOCKED | Phase 3 summary |
| A demo survey (`1RgQho2o36k`) was created on production through the app API in Phase 1 | tracker |

No earlier phase is treated as production-ready.

## 3. Work breakdown and result

| # | Work item | Result |
|---|---|---|
| 1 | Read history, inspect tree, update tracker first | Done (tracker updated before any code change) |
| 2 | Close Phase 3 BLOCKED checks | **Still BLOCKED** — no signed-in session in either browser tab (`sb_auth_token` absent). See `PHASE_3_CLOSURE_REPORT.md` |
| 3 | Server-side validation and data integrity | Implemented, unit-, parity- and real-API-tested. See `SERVER_VALIDATION_AND_SECURITY_AUDIT.md` |
| 4 | Full regression | Executed to the extent possible without login. See `FULL_REGRESSION_TEST_REPORT.md` |
| 5 | Read-only security / configuration audit | Done; 3 fixes applied, remaining findings listed |
| 6 | Production compatibility audit | **BLOCKED** (no credentials / no read-only DB access). Read-only SQL for the owner supplied |
| 7 | Staging readiness | No staging exists. Plan prepared; nothing created |
| 8 | Quality gates | Run; no regressions vs. baseline |
| 9 | Desktop 1440×900 and mobile 390×844 QA | Respondent flow done with real screenshots; signed-in screens BLOCKED |
| 10 | Documentation + tracker + final report | This folder |

## 4. Order of execution (and why)

1. Tracker first, then a refactor of `server/src/lib/survey-flow.ts` that exposes `walkSurvey` (no behaviour change; the Phase 2/3 termination and parity tests were re-run and pass).
2. A **baseline** real-API probe against the unmodified controller (so "before" is evidence, not memory).
3. Server validation module + controller wiring + auth/payload/rate-limit fixes.
4. Unit tests, client/server parity + seeded fuzz tests, endpoint tests; mutation-checked the parity test.
5. **After** real-API probe against the running dev API.
6. Quality gates, browser QA with screenshots, audits, documents.

## 5. Decisions recorded

| Decision | Reason |
|---|---|
| Server validation ships with `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` (default `enforce`) | Allows a safe rollout order (backend in `monitor`, then frontend, then `enforce`) so an old browser build can never be rejected unexpectedly |
| No schema change | Cleaning happens on write only; stored responses are never rewritten |
| Terminated submissions are stored as before (raw answers) | Existing Phase 2/3 behaviour and consumers rely on it; only *final* submissions are cleaned |
| Did not "fix" `config.test.ts` | Pre-existing stale expectation; editing it would look like weakening tests. Documented instead |
| Did not browse the real demo survey in the browser | Page views write insight events to that survey; used a read-only offline check against its JSON instead |
| Did not raise the public rate limit | Policy decision — recorded as finding F-08 for the owner |

## 6. Stop conditions honoured

No Phase 5 work, no commit, no push, no deploy, no production change. Final report ends with the readiness decision and waits for explicit approval.
