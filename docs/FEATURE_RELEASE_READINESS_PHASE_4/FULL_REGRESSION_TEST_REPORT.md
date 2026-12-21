# Full Regression Test Report

Date: 2026-12-21 · Environment: local only (Vite `:8080`, API `:3011`, local MySQL). All test surveys are fictional. Nothing ran against staging (none exists) or production.

Legend: **PASS-B** = verified in a real browser this phase · **PASS-API** = verified against the running local API · **PASS-T** = automated test only (not a browser check) · **BLOCKED** = needs a signed-in browser session · **NOT TESTED** = not exercised, stated openly.

## 1. Automated suites (final run)

| Suite | Baseline (end of Phase 3) | Phase 4 | Delta |
|---|---|---|---|
| Frontend tests (`npx vitest run`) | 306 pass / 2 fail | **313 pass / 2 fail** (75 files) | +7 new, no new failures |
| Server tests (`cd server && npx vitest run`) | 127 pass / 1 fail | **166 pass / 1 fail** (37 files) | +39 new, no new failures |
| Frontend `tsc -p tsconfig.app.json` | 99 errors | **99 errors** | 0 new, 0 in Phase 4 files |
| Server `tsc --noEmit` | 0 | **0** | — |
| ESLint (`eslint .`) | 68 problems | **68 problems** (46 errors, 22 warnings) | 0 new, 0 in Phase 4 files |
| Frontend `vite build` | OK | **OK** (chunk-size warning, pre-existing) | — |
| Server `npm run build` (`tsc`) | OK | **OK** | — |

The 3 failing tests are the same three as in Phases 2–3 (see §6). Phase 1/2/3 test files (`phase1-demo-logic`, `phase2-*`, `phase3-*`, `date-time-pickers`, server `survey-termination`, `phase3-terminated-consumers`, `partial-submissions`, `duplicate-protection`, …) all pass inside these full runs.

New Phase 4 tests:
* `server/tests/phase4-answer-validation.test.ts` — 37 tests (unit, endpoint, public-payload, token handling, legacy shapes).
* `server/tests/phase4-rate-limit-prune.test.ts` — 2 tests.
* `tests/phase4-server-validation-parity.test.ts` — 7 tests incl. 500-case seeded client/server fuzz (mutation-checked).

## 2. Survey editor

| Area | Status | Evidence |
|---|---|---|
| Create / edit / save / reload | **BLOCKED** (no login) | — |
| All question types render/normalise | PASS-T | `question-normalization`, `phase2-normalization`, editor SSR tests |
| Required / optional | PASS-T | `answer-values`-based tests, parity test |
| Conditional logic, AND / OR / groups | PASS-T | `phase2-logic-operators`, `phase3-flow-parity` (600-case fuzz) |
| Show/hide, termination, skip-to-page / question | PASS-T + **PASS-B (respondent side)** | §3 |
| Randomization of options / groups, fixed first/last | PASS-T + **PASS-B** | §3 |
| NPS config persistence | PASS-T | `phase2-nps`, `phase2-normalization` — editor save/reload BLOCKED |
| Date / time / date-range, dropdowns | PASS-T | `date-time-pickers.test.tsx` |
| Invalid-rule warnings | PASS-T | `validateLogicConfiguration` tests — visibility in the editor UI BLOCKED |

## 3. Respondent experience (real browser, fictional survey `0kG4QaGRMVs`)

| Check | Desktop 1440×900 | Mobile 390×844 | Evidence |
|---|---|---|---|
| Loading / welcome → start | PASS-B | PASS-B | scrollWidth = viewport width on welcome and page 1 |
| Pagination, progress ("Page 3 of 5 · 60 %") | PASS-B | PASS-B ("Page 2 of 3 · 67 %" on the skip path) | screenshots 03, 04, 07, 09 |
| Previous / Next | PASS-B (Previous kept the typed TARGET value) | PASS-B (button present) | |
| Required validation on Next | PASS-B (ROUTE, NUM, hidden-required) | PASS-B (ROUTE toast legible, no clipping) | screenshots 02, 03, 07 |
| Hidden question shown by logic then required | PASS-B (HIDDEN-REQUIRED appeared after choosing "Walk" and blocked Next) | — | screenshot 04 |
| Skip to question/page (branching) | — (API-verified) | PASS-B ("Skip…" jumped to TARGET, 3-page path) | screenshot 09 |
| Termination | PASS-B (state restored after refresh) | PASS-B ("Screened out" screen; stored as `terminated`) | screenshots 01, 08 |
| Randomization | PASS-B (accessibility snapshot: RAND groups shuffled — Echo, Bravo, Charlie, Alpha, Delta — while FIXED-FIRST / FIXED-LAST stayed first/last, "Other (fixed last)" always last, option order differs per group) | — | snapshot of page 1 |
| Refresh / restore | PASS-B (draft restored to page 5 of 5 after reload) | — | |
| Submission | PASS-B ("Response submitted" / "Thank you!") | PASS-B | screenshots 05, 10 |
| Submission retry after an HTTP 429 | — | PASS-B (UI: "Submission failed – Too many requests"; Submit again after the limiter reset succeeded) | see finding F-08 |
| Browser Back button | NOT TESTED | NOT TESTED | |
| Duplicate protection (setting on) | PASS-T (`duplicate-protection.test.ts`) | — | not exercised in browser (setting is off on the test survey) |
| NPS respondent screens | verified in Phase 3 (screenshots 02, 03, 06 of Phase 3) — **not re-run in Phase 4 browser** | | server NPS validation PASS-T/API |
| Horizontal overflow | none (1440) | none (`scrollWidth` = 390 on every page checked) | |

## 4. Answers and analytics

| Area | Status |
|---|---|
| Summary, Submissions, terminated rows/status, completion rate, last received | **BLOCKED** (browser) · PASS-T (`phase3-terminated-consumers`, `responses-processor`, `responses-layout`\*) |
| NPS summary and question analytics | **BLOCKED** (browser) · PASS-T |
| Filters / pagination | **BLOCKED** (browser) · PASS-T |
| CSV download and contents | **BLOCKED** (real download) · PASS-T (injection protection `= + - @` prefixes, terminated rows, NPS columns) |
| Bulk delete with disposable data | **BLOCKED** · PASS-T (`response-deletion.validation`, `phase3-terminated-consumers` deletion cases) |

\* one test in `responses-layout.test.tsx` is a pre-existing failure (§6).

## 5. Existing-survey compatibility

| Case | Status | Evidence |
|---|---|---|
| Survey without logic | PASS-T (server + client) | `phase4-answer-validation` legacy suite, `phase3-legacy-compat` |
| Old JSON / missing metadata / missing `options`, `isRequired` | PASS-T | same |
| Legacy `conditionalLogic` | PASS-T (client and new server validator) | |
| Legacy `jump_to_page` | PASS-T | `phase3-legacy-compat`, `phase3-flow-parity`; also live in the flow survey |
| Old statuses (`submitted`, `partial`, `draft`) | PASS-T | `partial-submissions`, Phase 3 population tests |
| Saved responses remain readable | PASS-T (no schema/data change) | |
| Real 42-question "Complete Controls Demo" JSON through the new validator | PASS (offline read-only run) | `evidence/offline_demo_survey_check.ts`: full valid set accepted, empty rejected |
| **Production data** | **BLOCKED** | see `PRODUCTION_COMPATIBILITY_AUDIT.md` |

## 6. Failing tests (all pre-existing, unchanged, not hidden or weakened)

| Test | Failure | Classification |
|---|---|---|
| `tests/question-inline-editor.test.tsx` › renders a non-interactive respondent answer sketch for text blocks | markup expectation | pre-existing (Phase 1) |
| `tests/responses-layout.test.tsx` › does not render the old responses hero or insights-rail controls in summary mode | markup expectation | pre-existing (Phase 1) |
| `server/tests/config.test.ts` › builds a production-safe config from explicit env | expects one origin; code also merges the production Vercel origin | pre-existing (finding F-13) |

## 7. Classification of issues

| Class | Items |
|---|---|
| Pre-existing, unchanged | the 3 failing tests; 99 frontend `tsc` errors; 68 ESLint problems; chunk-size warning |
| New regressions | **none** found (every count equals the baseline apart from added passing tests) |
| Fixed in Phase 4 | F-01…F-05, F-07 (see the audit) |
| Remaining | F-06, F-08 (decision), F-09…F-13, F-17; BLOCKED browser checks; Back-button not tested |

## 8. Test data created in this phase

Real-API probes and browser runs created fictional **submitted/terminated rows on the Phase 3 flow survey `0kG4QaGRMVs`** only. No demo-survey, production or existing-user data was modified or deleted.
