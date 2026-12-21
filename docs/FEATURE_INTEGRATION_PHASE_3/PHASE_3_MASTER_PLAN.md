# Phase 3 — Master Plan (Integration, Compatibility & Edge-Case Hardening)

Written **before any Phase 3 code change**, after a read-only audit of the repository, the Phase 0–2 documentation and the local database (structure only, no response data read).

## 1. Starting point (verified)

* Working tree = Phase 0–2 changes, uncommitted. No Prisma schema change in any phase so far.
* Local services: API `:3011`, Vite `:8080`, local MySQL. Production is not touched in this phase.
* Known pre-existing failures: `tests/question-inline-editor.test.tsx`, `tests/responses-layout.test.tsx`, `server/tests/config.test.ts`.

## 2. Audit findings that drive the plan

| # | Finding | Evidence | Action |
|---|---|---|---|
| A1 | `jump_to_page` existed in the editor at `HEAD` but **no runtime executed it** (only the never-called `automation-rules.ts`). Phase 2 now executes it. Old surveys that contain such rules change behaviour. | `git grep jump_to_page HEAD` | Document as the main legacy risk; keep rules untouched; add editor warning for rules without conditions; unit-test all legacy shapes |
| A2 | At `HEAD` a rule with **no conditions** was inert for every action. Phase 2 navigation/termination rules with no conditions apply to everyone. | `isLogicEnabled` at `HEAD` vs `isLogicRuleActive` | Keep (it is a Phase 2 feature, used by the Phase 2 test survey); add an editor **warning** and document |
| A3 | Local DB scan (7 surveys): only the Phase 2 test survey contains `jump_to_page` (4, all valid, forward); 5 surveys have no logic at all; none uses legacy `conditionalLogic`. | read-only API scan | Fixtures for the legacy shapes are unit-tested instead |
| B1 | Server-side termination check (`findServerTermination`) is a hand-written mirror of the client engine → drift risk. | code | Client/server **parity test** |
| B2 | Server does not enforce required fields or strip answers from skipped pages. | `submitResponse` | Document; no new blocking behaviour (a hidden/skipped required question can never block a submission) |
| C1 | Answers tab: Submissions view only shows when `completedResponses.length > 0`, so a survey with only terminated responses shows an empty state. | `AnswersTab.tsx` | Fix |
| C2 | `SummaryCard` “last received” uses the *oldest* response of a desc-sorted list. | `SummaryCard.tsx` | Fix + show terminated count |
| C3 | CSV: quotes not escaped, no formula-injection guard, NPS has no summary rows. | `CSVExporter.ts` | Harden, keep format backward compatible |
| C4 | CSV and analytics use `completedResponses` (submitted/partial, never terminated/draft); Submissions table uses non-draft rows incl. terminated. | `useAnswersTab.ts` | Verify + tests |
| D1 | Bulk delete (`deleteResponses`) only deletes `submitted`, so terminated rows can never be removed from the UI. | `survey.ts` | Include `terminated` |
| D2 | Insights: submissions count = `submitted` only (correct), but a terminated session counts as a **drop-off** and can be inferred as a “completed” session. | `survey-insights.ts` | Add `form_terminate` event (column is a plain string: no migration), exclude from drop-off |
| D3 | E-mail notifications only fire for `status === 'submitted'`. Duplicate protection and access limits count `submitted` only. | `survey-notifications.ts`, `duplicate-protection.ts` | Verify with tests |
| D4 | Webhook / automation rules are **configuration only**; nothing executes them anywhere (client or server). | grep | Document exactly; no webhook can fire for any response status |
| D5 | Retention clean-up and account data export include every status (intentional: it is the owner's data). | code | Document |

## 3. Work packages

1. **Legacy compatibility** — audit (this plan + `LEGACY_COMPATIBILITY_AUDIT.md`), fixtures, unit tests, editor warning.
2. **Terminated consumers** — fixes C1–C3, D1, D2 + tests; documented per consumer in `EXPORT_AND_AUTOMATION_AUDIT.md`.
3. **Parity test** client vs server termination.
4. **Phase 3 test survey** created through the real API (never touching the Phase 1/2 surveys).
5. **Browser verification** — NPS (0, 7, 8, 9, 10, follow-ups, edit/reload, CSV), randomization with two isolated browser sessions, skip/termination edge cases, Answers audit, desktop + 390 px.
6. **API-level** tampering / duplicate tests with real requests.
7. **Regression** — full frontend + server suites, `tsc`, lint, build; failures classified pre-existing / new / fixed / remaining.
8. **Docs** — the six Markdown files, visual guide, screenshots, tracker update.

## 4. Out of scope / guardrails

No schema migration, no UI redesign, no new features beyond the consistency fixes above, no commit/push/deploy, no production access, no deletion of existing surveys or responses. Any schema-affecting finding is reported and waits for approval.

## 5. Outcome

See `PHASE_3_SUMMARY.md`. All work packages were executed except the signed-in browser parts of package 5 (Answers tab, CSV download, NPS editor edit/reload), which are BLOCKED because no login was available; they are recorded as such, not as passed.
