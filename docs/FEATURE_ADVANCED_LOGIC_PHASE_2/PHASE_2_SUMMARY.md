# Phase 2 Summary — Advanced Survey Logic, Branching, Termination & Randomization

**Status: IMPLEMENTED AND TESTED LOCALLY. NOT COMMITTED, NOT PUSHED, NOT DEPLOYED.**
Waiting for explicit approval before any production change.

Environment used: local Vite (`:8080`) + local Express API (`:3011`) + the existing local MySQL database, real browser (Cursor IDE browser, desktop and 390 px mobile emulation). No mock APIs, no fake success results. Production (Vercel / Railway) was not touched.

Status vocabulary: **PASS** (executed and observed) · **FAIL** · **PARTIALLY SUPPORTED** · **NOT TESTED** · **NOT DEPLOYED**.

---

## 1. Features implemented

| # | Feature | Status |
|---|---|---|
| 1 | Real **termination** (end screen, no continue, no normal submit, refresh-proof, stored `terminated` status, configurable title/message, existing data kept) | PASS |
| 2 | **Skip logic / page branching** (forward only, no loops, correct progress, path-aware Previous, skipped/hidden questions never block validation) | PASS |
| 3 | Operators: is, is not, is any of, is none of, is empty, is not empty, `>`, `>=`, `<`, `<=` | PASS (unit + browser) |
| 4 | **AND / OR** and one level of **condition groups** | PASS |
| 5 | Actions: show, hide, disable completion, terminate, skip to page, skip to question | PASS |
| 6 | **Randomization** of options (with *keep position*) and of question order (groups, same page only), seeded and stable across back / refresh | PASS |
| 7 | Dedicated **NPS** question (0–10, promoter / passive / detractor, optional follow-up per category, NPS analytics) | PASS |
| 8 | Editor configuration in the existing panels, with validation messages | PASS (see §5 for per-screen status) |
| 9 | Server-side enforcement of termination (client cannot fake or bypass it) | PASS |
| 10 | Terminated rows visible in Submissions with a badge; excluded from Summary / NPS aggregates | PASS |
| 11 | Phase 2 test survey with fictional respondents | PASS |

## 2. Files changed (Phase 2 only; Phase 0/1 uncommitted work was preserved)

**New**
- `src/features/survey-response/lib/survey-flow.ts` — pages, trigger page, effective answers, navigation path, termination, validation of rule configuration
- `src/features/survey-response/lib/randomization.ts` — seeded shuffle with fixed positions
- `src/lib/nps.ts` — NPS options, categories, score maths, follow-up key
- `src/features/survey-response/components/NpsQuestionRenderer.tsx`, `SurveyTerminatedPage.tsx`
- `server/src/lib/survey-flow.ts` — server mirror evaluator
- `scripts/demo/build-phase2-test-survey.mjs` — builds the Phase 2 test survey through the REST API
- Tests: `tests/phase2-*.test.ts(x)` (7 files + helper), `server/tests/survey-termination.test.ts`

**Modified**
- Types / normalization: `src/types/survey.ts`, `src/lib/question-normalization.ts`, `src/lib/answer-values.ts`
- Respondent: `PublicSurvey.tsx`, `QuestionRenderer.tsx`, `question-visibility.ts`, `response-draft-storage.ts`, `useSurveyResponseLogic.ts`, `useSubmitResponse.ts`
- Editor: `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionInlineEditor.tsx`, `editor-blocks.ts`, `BlockInserter.tsx`
- Analytics / submissions: `ResponsesProcessor.ts`, `ResponseCardItem.tsx`, `submission-rows.ts`, `SubmissionsTableView.tsx`, `useAnswersTab.ts`, `useQuerySurveyResponses.ts`, `src/utils/type-mappers.ts`
- Server: `server/src/controllers/survey.ts`
- Test updated on purpose: `tests/question-settings-popover.test.tsx` (it asserted “Randomize options” is **absent**; Phase 2 supports it, so it now asserts it is present)

## 3. Architecture decisions
1. **No Prisma migration.** `SurveyResponse.status` is a free string; `terminated` is a new value. Rule data lives in the existing `Question` JSON. Rollback = do not deploy.
2. **Forward-only jumps**; a rule fires when the respondent *leaves* its trigger page (the latest page among the rule's source questions). Loops are impossible by construction.
3. **Effective answers**: only visible questions on pages of the actual navigation path are evaluated, validated and submitted — stale answers from a path the user left are never stored.
4. **Server mirror evaluator**: the client announces `submissionMode: 'terminated'`, the server re-evaluates the rules. Mismatch → `422 NO_TERMINATION_RULE`. A tampered final submit that *should* have terminated is stored as `terminated` and refused with `403 SURVEY_TERMINATED`. A terminated response can never become `submitted`.
5. **Seeded randomization** (xmur3 + mulberry32). Seed = response id (preview: per-load seed), so order is stable across refresh/Back and different between respondents. Content blocks and `fixed` items keep their position.
6. **Opt-in listing of terminated responses** (`?includeTerminated=true`) so every existing consumer keeps its previous counts.
7. A rule belongs to one **carrier block** (`Question.logic`); several rules on one page require several carrier blocks (e.g. a note block).

## 4. API / database changes
| Item | Change |
|---|---|
| Prisma schema | **none** |
| `SurveyResponse.status` | new value `terminated` |
| `SurveyResponse.metadata` | new keys `termination{title,message}`, `randomization{seed}`, `nps{<questionId>:{score,category}}` |
| `POST /api/surveys/respond` | new `submissionMode: 'terminated'`; new errors `422 NO_TERMINATION_RULE`, `403 SURVEY_TERMINATED` |
| `GET /api/surveys/:id/responses` | optional `?includeTerminated=true` (default unchanged) |
| `Question` JSON | `logic.groups`, actions `terminate_survey` / `jump_to_block`, `randomizeOptions`, `randomizationGroup`, option `fixed`, type `nps`, `npsFollowUp` |

## 5. Test results

### 5.1 Automated
| Suite | Result |
|---|---|
| New Phase 2 frontend tests (53 cases in 7 files: operators, flow engine, randomization, NPS, normalization, SSR UI, response mapper) | PASS |
| Phase 1 demo logic tests (`tests/phase1-demo-logic.test.ts`) | PASS |
| New server tests `server/tests/survey-termination.test.ts` (6) | PASS |
| Full frontend suite | 234 passed / 2 failed — the 2 failures are **pre-existing** (`question-inline-editor`, `responses-layout`), unrelated to Phase 2 |
| Full server suite | 113 passed / 1 failed — `config.test.ts › builds a production-safe config…` is **pre-existing** |
| `tsc` on Phase 2 files | no new errors; remaining errors are in pre-existing code (`QuestionCard`, `editor-blocks` heading types, `PublicSurvey` Json types …). One Phase 2 induced error (`question-visibility.ts` `targetId`) was fixed |

### 5.2 Real browser + real local API / MySQL (Phase 2 test survey, fictional respondents)
| Scenario | Desktop | Mobile 390 px | API / DB evidence |
|---|---|---|---|
| Consent = No → termination screen, no Next/Submit | PASS | – | row `status=terminated`, `metadata.termination.title="Participation ended"` |
| Refresh on termination screen stays terminated | PASS | – | – |
| Age < 18 = No → “Not eligible” | PASS | – | DB row of this run **not re-queried** (UI only) |
| Tampered final submit (consent = No) | – | – | `403 SURVEY_TERMINATED`, stored as `terminated` |
| Second final submit on a terminated response | – | – | `403 SURVEY_TERMINATED` |
| `submissionMode: terminated` without matching rule | – | – | `422 NO_TERMINATION_RULE` |
| Branch Student → page 4 → page 6, Previous returns along the path | PASS | – | – |
| Branch Employed → page 3 → page 6 | – | PASS | no school/job-search answers stored |
| Branch Unemployed → page 5 → page 6, Previous keeps answers | PASS | – | – |
| Progress counts only pages on the path (“PAGE 3 OF 6”) | PASS | PASS | – |
| AND, OR, group `A AND (B OR C)`, is empty / not empty, is none of, `>=`, `<` | PASS | PASS (OR, NONE OF) | – |
| Hide-block action | PASS | – | – |
| Hidden / skipped required questions do not block Next / Submit | PASS | PASS | – |
| Required validation message on the current page | PASS | PASS | – |
| Disable-completion action (Submit disabled until “Yes”) | PASS | – | – |
| Randomized options with fixed “Other” last; grouped questions shuffled, heading and fixed item stay | PASS | PASS (visual) | – |
| Randomized order stable after refresh and page restore | PASS | – | seed stored in `metadata.randomization.seed` |
| Different order for two respondents | PARTIALLY SUPPORTED — unit-tested (different seeds), not compared live in two browser sessions | – | – |
| NPS: 0–10 control, category-specific follow-up prompts | PASS | PASS | – |
| NPS stored: score 4 (detractor) and score 10 (promoter, with follow-up) | PASS | PASS | `answers` has score + `<id>::followup`, `metadata.nps` correct |
| NPS passive (7–8) end-to-end in the browser | NOT TESTED (unit-tested) | – | – |
| NPS required follow-up error | NOT TESTED in browser (unit-tested) | – | – |
| Successful completion / thank-you page | PASS | PASS | row `status=submitted`, 2 submitted + terminated rows counted correctly |
| Re-submit of an already submitted response | NOT TESTED in this phase (Phase 1 duplicate protection unchanged; server test covers terminated mode only) | – | – |

### 5.3 Editor
| Check | Result |
|---|---|
| Terminate settings (title + message) | PASS (screenshot) |
| Conditions row with operator and value | PASS |
| AND/OR + condition group UI | PASS |
| Logic validation message (“Choose a target block.”) shown and cleared | PASS |
| Randomize options / Shuffle order settings | PASS |
| Editor **Save** round-trip: 14 rules, groups and actions identical before / after | PASS |
| “Skip to page” selector interaction | NOT TESTED in browser (rules are stored and rendered via tests; created by script) |
| NPS settings popover (labels, follow-up prompts) | NOT TESTED in browser (SSR test only) |
| Answers → Summary: NPS score, categories, follow-up comments | PASS (NPS score 0 = 50 % promoters − 50 % detractors) |
| Answers → Submissions: **Terminated** badge, Summary excludes terminated | PASS (after fix below) |

### 5.4 Phase 1 regression
- Phase 1 demo survey (`/p/MfoLpX81UXg`): loads, shows 5 pages, required validation works — PASS.
- Phase 1 unit tests — PASS.
- A full submission of the Phase 1 demo was **deliberately not repeated** to avoid writing new responses to it — NOT TESTED.

## 6. Defects found during real testing and fixed
1. `dbSurveyResponseToSurveyResponse` dropped `status`, so terminated responses were shown as “Submitted” and not excluded from the Summary. Fixed in `src/utils/type-mappers.ts`; regression test `tests/phase2-response-mapper.test.ts`.
2. The Submissions table received the Summary list (terminated excluded). `useAnswersTab` now returns two lists: completed responses for analytics, non-draft responses (incl. terminated) for the table.
3. Type error introduced by the new action types in `question-visibility.ts` — narrowed to `hide_block` / `show_block`.

## 7. Known limitations / open points
- **Legacy `jump_to_page` actions** existed in the data model but were inert; they are now live. Any existing survey that already contains such an action will start branching. A read-only scan of the 7 local surveys found `jump_to_page` only in the Phase 2 test survey; production data was not inspected.
- One rule per carrier block; no nested groups beyond one level.
- Jumps are forward-only (by design). Randomizing questions across pages is not supported (same page only).
- CSV export, insights and automation / webhook triggers were not reviewed for terminated responses — NOT TESTED. Terminated responses are excluded from Summary, so exports based on it exclude them.
- On the public page the first question appears after the response session is created (needed for the randomization seed); locally ~1–2 s.
- The public-write rate limit (30 / 5 min / IP) was hit once while running the tamper tests locally (“Too many requests”); production limits are unchanged.
- Editor question numbers count conditionally hidden questions, the respondent view does not (pre-existing behaviour).
- Pre-existing failing tests and `tsc` errors are listed in §5.1; they were not touched.

## 8. Screenshots (`screenshots/`)
| File | Shows |
|---|---|
| `01-termination-consent-desktop.png` | termination screen |
| `02-branching-flow-desktop.png` | branch landed on the unemployed page, “PAGE 3 OF 6” |
| `03-conditional-questions-and-or-desktop.png` | conditional questions (AND / OR) |
| `05-validation-error-mobile.png` | required-field validation, mobile |
| `06-randomized-options-desktop.png`, `06b-randomized-options-mobile.png` | randomized options with fixed last item |
| `07-nps-question-desktop.png`, `07b-nps-question-mobile.png` | NPS 0–10 with follow-up |
| `08-successful-completion-mobile.png` | thank-you page |
| `10-randomization-settings-editor.png` | Randomize options / Shuffle order |
| `11-terminate-settings-editor.png` | terminate action settings |
| `12-logic-conditions-editor.png` | condition row |
| `13-and-or-condition-group-editor.png` | AND/OR group |
| `14-logic-validation-error-editor.png` | logic validation error |
| `15-nps-analytics-editor.png` | NPS analytics |
| `16-submissions-terminated-badge-editor.png` | Terminated badge |

No credentials, tokens or signed-in e-mail addresses appear in screenshots (editor screenshots are cropped to hide the sidebar).

## 9. Local and production status
- **Local:** working; Phase 2 test survey `Phase 2 – Advanced Logic Test Survey` exists in the local DB (public code `boQ2HbcHDRs`) with fictional responses (2 submitted, terminated attempts). Phase 1 demo survey and its responses were not modified.
- **Production:** NOT DEPLOYED. No push, no commit, no Vercel / Railway action, no production database access.

## 10. Deployment readiness
**Not approved for production.** Technically no migration is required and rollback is simply not deploying, but before a deployment decision:
1. Review/commit the working tree (Phase 0/1/2 changes are all uncommitted together).
2. Decide how to treat existing surveys that contain legacy `jump_to_page` actions.
3. Review CSV export / automations for terminated responses.
4. Run the same scenarios on a staging environment (not available in this phase) and execute the NOT TESTED items above.
5. Explicit approval from the owner.
