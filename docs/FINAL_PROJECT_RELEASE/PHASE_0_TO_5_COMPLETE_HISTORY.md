# Phase 0 – 5 Complete History

Detailed per-phase evidence lives in the phase folders; this file is the chronological index. All dates 2026-12-21 unless noted. **Nothing from any phase is committed, pushed or deployed.**

| Phase | Folder | What happened | Result |
|---|---|---|---|
| 0 — Discovery & audit | `docs/FEATURE_DISCOVERY_PHASE_0/` | 36 insertable blocks inspected, local vs production compared, API / DB flow traced; read-only | gaps found: no NPS, randomization, termination, branching; automation / hidden / calculated fields UI-only. **Completed locally** |
| 1 — Demo survey & core respondent experience | `docs/FEATURE_DEMO_SURVEY_PHASE_1/` | 42-question demo survey, validation fixes (date / time, formats), respondent UX, production-vs-local comparison | **Tested locally**; demo **survey data** was created on production via the API, **code not deployed** (the deployed build ignores `>` operators and some validations — recorded as FAIL in production columns) |
| 2 — Advanced logic, termination, randomization | `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/` | logic groups, operators, `terminate_survey`, `jump_to_block`, seeded randomization, NPS block, server termination check | **Tested locally** |
| 3 — Integration & hardening | `docs/FEATURE_INTEGRATION_PHASE_3/` | terminated / NPS handled in Summary, Submissions, CSV, insights, bulk delete; legacy-compat audit; parity tests; 86 new tests | **Tested locally, partially complete** — signed-in browser checks BLOCKED |
| 4 — Release readiness | `docs/FEATURE_RELEASE_READINESS_PHASE_4/` | server-side answer validation + rollout flag, token-confusion fix, payload minimisation, limiter memory, CORS header, real-API probe (34 cases before / after), 46 new tests, security audit F-01…F-19 | release decision **PARTIALLY READY** |
| 5 — Closure & controlled release | `docs/FINAL_PROJECT_RELEASE/` | see below | **IN PROGRESS** — blocked at owner-input and approval gates |

## Phase 5 work (this session)

* Consolidated pending list (`PENDING_ITEMS_CONSOLIDATED.md`).
* **Security:** F-08 rate-limit redesign (measured cost per respondent, endpoint-specific + identity buckets, `TRUST_PROXY_HOPS`, diagnostics); **new F-20: the 2FA login challenge token was accepted as a full session** (fixed, HS256 pinned); F-12 env-driven CORS (staging-safe); F-06 headers (API + `vercel.json`); F-09 limiter hard cap; F-10 / F-11 stray files removed after inspection; F-13 fixed; F-17 readiness endpoint; F-21 public read limit.
* **Validation:** 34 enforce cases re-run against the real API (identical to Phase 4), 17 monitor cases + log evidence.
* **Compatibility tooling:** `server/scripts/legacy-compat-audit.ts` + verified read-only SQL; production gate BLOCKED.
* **Quality:** server tests 166/1 → 195/0, frontend `tsc` 99 → 15, ESLint 68 → 64, builds green.
* **Browser (unsigned):** Back / Forward restore, NPS promoter / passive paths, duplicate and tampered submissions, mobile 390 px overflow check.
* **Ops:** backup / restore procedure verified locally, staging plan with cost estimate, commit plan, release package.
* **Blocked:** Phase 3 signed-in checks (sign-in), production compatibility (owner data), staging (approval), production deployment (gates + approval).

## Status per phase (allowed vocabulary)

| Phase | Status |
|---|---|
| 0 | COMPLETED (locally; discovery only) |
| 1 | TESTED LOCALLY |
| 2 | TESTED LOCALLY |
| 3 | PARTIALLY COMPLETE (BLOCKED items: signed-in checks) |
| 4 | PARTIALLY COMPLETE (security findings closed locally; staging / compatibility BLOCKED) |
| 5 | IN PROGRESS (BLOCKED at approval gates) |
