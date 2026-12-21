# Phase 2 Master Plan — Advanced Survey Logic, Branching, Termination & Randomization

Date: 2026-12-21 · Repository: `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` (same application — no second app, no replaced theme/architecture/database/backend).

Related documents (same folder):
`ADVANCED_LOGIC_SPECIFICATION.md` · `TERMINATION_AND_BRANCHING_SPECIFICATION.md` · `RANDOMIZATION_AND_NPS_SPECIFICATION.md` · `IMPLEMENTATION_AND_TEST_PLAN.md` · `PHASE_2_SUMMARY.md` · `PHASE_2_VISUAL_GUIDE.html`.
Phase 0 (`docs/FEATURE_DISCOVERY_PHASE_0/`) and Phase 1 (`docs/FEATURE_DEMO_SURVEY_PHASE_1/`) documentation is read-only for this phase.

## 1. Goal
Make the existing builder support advanced respondent logic **that actually executes in the running application** — not just options that can be configured in the editor:

1. Real survey termination (end screen, no continuation, no completed submission, refresh-proof, stored status, configurable message).
2. Skip logic / page branching (skip to page, skip to question's page, multiple conditions, no invalid/circular destinations, correct progress, consistent Previous, skipped questions never block validation).
3. Advanced conditional logic (10 operators, AND/OR, multiple condition groups, show / hide / disable completion / terminate / skip), identical rules in editor and runtime.
4. Randomization (answer options, questions within a page, selected question groups, fixed positions, stable across refresh/back navigation, IDs never change).
5. A dedicated NPS question type (0–10, promoter 9–10 / passive 7–8 / detractor 0–6, follow-up, storage, rendering, analytics).
6. Editor controls (conditional logic panel + block options) in the existing theme, with validation and helpful messages.
7. Data integrity (visible-only validation, no duplicate answers, logic survives save/reload, existing responses still readable).

## 2. Inputs read before starting
| Document | Findings used |
|---|---|
| `PHASE_0_SUMMARY.md` / `PHASE_0_MASTER_DISCOVERY.md` | Only `show_block` / `hide_block` executed; `jump_to_page`, `require_answer`, `calculate`, `disable_completion` were UI-only; no NPS / randomization / termination; manual Save; whole survey is one JSON document; server does not validate question contents; production = commit `72b8fd0`. |
| `CODEBASE_ARCHITECTURE.md` | Express + Prisma + MySQL; `SurveyResponse.status` is a free `String`, `metadata` is JSON; respondent flow lives in `PublicSurvey.tsx` + `useSurveyResponseLogic`; `normalizeQuestion` (frontend) drops unknown fields. |
| `PHASE_1_SUMMARY.md` | Phase 1 added per-page validation, `disable_completion` enforcement, numeric operators, themed pickers, progress under subtitle, unique option ids. Demo survey (`/p/MfoLpX81UXg`, local; `/p/1RgQho2o36k`, production) and its responses must not be reseeded or edited. |

## 3. Codebase audit (what works / what must change)
| Area | Current state (verified in source) | Phase 2 action |
|---|---|---|
| Condition operators | `expression-runtime.ts` already implements is / is not / is any of / is none of / empty / not empty / `>` `>=` `<` `<=`. Editor labelled them "is not any of" and only offered numeric operators for Number inputs. | Keep engine, relabel ("is none of"), allow numeric operators for NPS / number sources; add automated operator matrix. |
| AND / OR | One flat group per rule (`logic.match`). No nested groups. | Add `logic.groups[]` (each with its own AND/OR) combined with the flat conditions by `logic.match`. |
| Actions executed at runtime | `show_block`, `hide_block`, `disable_completion` (Phase 1). `jump_to_page` configurable but ignored. | Execute `jump_to_page`; add `jump_to_block` and `terminate_survey`. |
| Page model | Pages are derived in `PublicSurvey.tsx` from **visible** questions split at `pageBreak` blocks; empty pages silently disappear (so page numbers shift). | New pure module builds **structural** pages (stable numbers) and a navigation path over them; empty pages are skipped, not renumbered. |
| Navigation state | `pageIndex` +1 / −1 only; history not tracked. | Path-based navigation: Previous = predecessor on the computed path (refresh-safe, no history stack). |
| Validation | `handleNext` validates the current page; `handleSubmit` validates **all** visible questions (would block on pages skipped by branching). | Submit validates only questions on pages the respondent actually traversed; answers of skipped / hidden questions are not submitted. |
| Termination | Not implemented. Phase 1 emulated it with `disable_completion`. | New `terminate_survey` action, end screen, `terminated` response status (no schema change), server-side enforcement. |
| Response lifecycle | `startResponseSession` → `draft`; `submitResponse` → `submitted` (rejects second submit). Draft kept in `localStorage`. | Add `terminated` status; server verifies the rule before accepting; submit of a terminated response is rejected; refresh restores the end screen. |
| Randomization | None. | Seeded, deterministic shuffle (seed = response id) for options and for question groups within a page. |
| NPS | Linear scale (10 options, 1–10) only. | New `nps` question type / block, renderer, settings, analytics. |
| Analytics | `ResponsesProcessor` + `ResponseCardItem`; summary includes every non-draft response. | Exclude `terminated` from completed-response summaries, show them in Submissions with their own status; NPS card. |
| Server | `submitResponse` stores anything; no logic knowledge. | Small pure `survey-flow.ts` (parity-tested against the frontend) used only to verify termination. |

## 4. Scope decisions
| Decision | Rationale |
|---|---|
| **No database migration.** | `SurveyResponse.status` is a plain string (`terminated` is a new value); termination details live in `metadata` JSON; new question fields live in the existing `questions` JSON column. |
| Logic is stored on the existing `Question.logic` object (backward compatible). | Old surveys keep working; `normalizeQuestion` is extended so new fields survive load/save. |
| Navigation/termination rules are evaluated when the respondent **leaves a page** (Next / Submit). | Avoids accidental termination on a mis-click; matches common survey tools; deterministic for refresh. |
| Jumps may only go **forward**. | Eliminates circular navigation by construction; editor validation + runtime guard both enforce it. |
| Randomization is seeded by the response id. | Same order after refresh / Previous without storing per-respondent order; analytics can re-derive it. |
| Skip-to-question lands on the **page** containing the question. | The renderer is page-based; documented as page-level granularity. |
| Server enforces termination for `terminated` / final submissions using a small mirror of the evaluator. | The client cannot be trusted; parity is covered by a shared test matrix. |

## 5. Work packages
| WP | Output | Files (new unless noted) |
|---|---|---|
| WP0 | Documentation + audit | this folder |
| WP1 | Types + normalization for new logic / randomization / NPS fields | `src/types/survey.ts` (mod), `src/lib/question-normalization.ts` (mod) |
| WP2 | Flow engine (pages, rules, termination, path, active answers, config validation) | `src/features/survey-response/lib/survey-flow.ts` |
| WP3 | Randomization engine | `src/features/survey-response/lib/randomization.ts` |
| WP4 | NPS (type, block, renderer, answer helpers, analytics) | `src/lib/nps.ts`, `NpsQuestionRenderer.tsx`, edits to editor blocks / renderer / ResponsesProcessor |
| WP5 | Respondent runtime (path navigation, termination screen, refresh restore, progress, submit filtering) | `PublicSurvey.tsx`, `useSurveyResponseLogic.ts`, `response-draft-storage.ts` (mod), `SurveyTerminatedPage.tsx` |
| WP6 | Server enforcement (`terminated` status, session read, final-submit guard) | `server/src/lib/survey-flow.ts`, `server/src/controllers/survey.ts` (mod) |
| WP7 | Editor: logic panel (groups, new actions, targets, validation), block options (randomization, NPS) | `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionInlineEditor.tsx` (mod) |
| WP8 | Analytics / submissions (terminated status, NPS card) | `submission-rows.ts`, `SubmissionsTableView.tsx`, `useAnswersTab.ts`, `ResponseCardItem.tsx` (mod) |
| WP9 | Automated tests | `tests/phase2-*.test.ts(x)`, `server/tests/phase2-*.test.ts` |
| WP10 | Phase 2 test survey (new, clearly named) + real browser / API tests + screenshots | `scripts/demo/build-phase2-test-survey.mjs` |
| WP11 | Final documentation + HTML guide | this folder |

## 6. Safety rules (applied throughout)
- Existing uncommitted Phase 0/1 work (41 changed paths at the start of Phase 2) is preserved: no reset, stash, discard or overwrite; new code is layered on top.
- No commit, no push, no deploy (Vercel / Railway), no production writes, no schema change.
- Existing surveys and responses are not deleted or reseeded; the Phase 1 demo survey is untouched. A new survey named **"Phase 2 – Advanced Logic Test Survey"** is created locally through the application's REST API.
- No credentials in documents, screenshots, logs or Git. Test respondents are fictional.
- A feature is marked PASS only after it was exercised (automated test and/or real browser + API). Everything else is reported as NOT TESTED / PARTIALLY SUPPORTED.

## 7. Risks
| Risk | Mitigation |
|---|---|
| Frontend / server evaluators drift | One shared fixture matrix runs against both (`tests/phase2-flow-parity.test.ts`). |
| `normalizeQuestion` drops new fields | Round-trip unit test for every new field. |
| Terminated status leaking into summaries | Filter in `useAnswersTab`; regression test. |
| Changing Phase 1 behaviour | Phase 1 tests kept green; Phase 1 demo survey re-run as regression in the browser. |
| Randomization changing stored ids | Only display order changes; ids and stored answers are untouched (asserted in tests). |
| Production not updated | Explicit "NOT DEPLOYED" status; deployment checklist in the summary; stop before any production change. |
