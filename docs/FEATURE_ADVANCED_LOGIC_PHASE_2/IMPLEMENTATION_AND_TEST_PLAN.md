# Implementation and Test Plan

## 1. Architecture

```
Editor (React)                                   Respondent (React)                         Server (Express / Prisma / MySQL)
──────────────                                   ──────────────────                         ──────────────────────────────────
QuestionConditionalLogic  ─┐                     PublicSurvey.tsx                           POST /surveys/respond
QuestionSettingsPopover    ├─ writes ─► Question.logic / randomization / npsFollowUp         submissionMode: 'terminated' | 'partial' | final
QuestionInlineEditor      ─┘   (JSON in Survey.questions, saved with the existing Save)     └─ lib/survey-flow.ts (terminate check)
        │                                                │                                  GET  /surveys/respond/session/:id → status
validateLogicConfiguration  ◄──── shared ────►  survey-flow.ts (pure)                       SurveyResponse.status: draft|partial|submitted|terminated
                                                  ├ buildSurveyPages / resolveNavigation    SurveyResponse.metadata.termination / randomization / nps
                                                  ├ computeNavigationPath (progress, Previous)
                                                  ├ findTermination
                                                  └ getActiveAnswers
                                                randomization.ts (seeded shuffle)
                                                useSurveyResponseLogic (draft + session restore)
```

## 2. Pure modules (no React) — easy to unit test
| Module | Exports |
|---|---|
| `src/features/survey-response/lib/survey-flow.ts` | `buildSurveyPages`, `getRuleTriggerPage`, `getEffectiveAnswers`, `findTermination`, `resolveNextPage`, `computeNavigationPath`, `getActiveQuestions`, `validateLogicConfiguration`, `DEFAULT_TERMINATION_MESSAGE` |
| `src/features/survey-response/lib/randomization.ts` | `createSeededRandom`, `shuffleWithFixed`, `getRandomizedQuestionOrder`, `applyOptionRandomization`, `usesRandomization` |
| `src/lib/nps.ts` | `getNpsCategory`, `summarizeNps`, `NPS_OPTIONS`, `buildNpsOptions`, `npsFollowUpKey` |
| `server/src/lib/survey-flow.ts` | `evaluateLogicRule`, `findMatchingTermination` |

## 3. Data / API changes
| Item | Change | Migration |
|---|---|---|
| `Question` JSON | new optional fields: `logic.groups`, action types `terminate_survey` / `jump_to_block`, `randomizeOptions`, `randomizationGroup`, option `fixed`, `npsFollowUp`, types `nps` | none |
| `SurveyResponse.status` | new value `terminated` (column is a free `String`) | none |
| `SurveyResponse.metadata` | `termination`, `randomization`, `nps` keys | none |
| `POST /api/surveys/respond` | new `submissionMode: 'terminated'`; new error codes `SURVEY_TERMINATED` (403), `NO_TERMINATION_RULE` (422) | none |
| `GET /api/surveys/respond/session/:id` | unchanged shape; already returns `status` and `metadata` | none |
| Dashboards / lists | `terminated` excluded from Summary aggregates | none |

No Prisma schema change, therefore no rollback script is needed. Rollback = not deploying the code; stored `terminated` rows remain readable (they are ordinary rows with a different status string and are ignored by the old build's summaries only if filtered — the old build would list them as normal submissions).

## 4. Implementation order
1. Types + normalization → 2. `survey-flow.ts` + tests → 3. `randomization.ts` + tests → 4. `nps.ts` + renderer + analytics → 5. respondent runtime → 6. server enforcement → 7. editor panels → 8. analytics/submissions → 9. Phase 2 test survey → 10. browser tests + screenshots → 11. documentation.

## 5. Automated test plan
| Suite | File | Covers |
|---|---|---|
| Operators | `tests/phase2-logic-operators.test.ts` | all 10 operators incl. arrays, empty, numeric edge cases |
| Groups / AND / OR | same | flat AND, flat OR, nested group `A AND (B OR C)`, legacy `conditionOperator` |
| Flow engine | `tests/phase2-survey-flow.test.ts` | pages, trigger page, skip to page / block, forward-only, invalid targets, empty pages, loops, termination priority, progress, Previous, active questions, required-field scoping |
| Config validation | same | every issue in `ADVANCED_LOGIC_SPECIFICATION.md` §5 |
| Randomization | `tests/phase2-randomization.test.ts` | determinism per seed, difference across seeds, fixed options, groups, content blocks fixed, ids unchanged, answers unaffected |
| NPS | `tests/phase2-nps.test.ts` | categories 0–10, NPS score maths, follow-up key, validation, normalization round-trip |
| Normalization | `tests/phase2-normalization.test.ts` | new fields survive `normalizeQuestion` |
| Frontend ↔ server parity | `tests/phase2-flow-parity.test.ts` | same fixtures through both evaluators |
| UI rendering (SSR) | `tests/phase2-ui.test.tsx` | NPS renderer, termination page, logic panel strings |
| Server | `server/tests/phase2-termination.test.ts` | terminated mode, 422 / 403 paths, no data loss, submitted rows unchanged |
| Regression | existing suite (Phase 0/1 tests) | unchanged results except the two pre-existing failures |

Pre-existing failures (before Phase 2): `tests/question-inline-editor.test.tsx` and `tests/responses-layout.test.tsx` (1 test each) — reported separately.

## 6. Real-application test plan (local backend + MySQL + browser)
Test survey: **"Phase 2 – Advanced Logic Test Survey"**, created through the REST API with the signed-in browser session (no credentials stored), published locally. The Phase 1 demo survey is not modified.

| # | Scenario | Evidence |
|---|---|---|
| T1 | Age gate: "Are you above 18?" = No → Next → termination screen; stored `terminated` | screenshot + API |
| T2 | Same session, refresh → still terminated; direct API final submit → 403 | API |
| T3 | Consent = No → terminates; Consent = Yes → continues | screenshot |
| T4 | Show / hide conditional block | screenshot |
| T5 | AND rule; OR rule; nested group | respondent runs |
| T6 | Numeric rule (years > 5; NPS ≤ 6) | respondent runs |
| T7 | Employment branching (Employed / Student / Unemployed), three paths | screenshots, stored answers |
| T8 | Previous after branching | step log |
| T9 | Required question on skipped page does not block submit | submit succeeds |
| T10 | Randomized options / questions: order differs between two respondents, stays after refresh and Previous | DOM order logs, screenshots |
| T11 | NPS: scores 3 / 8 / 10 give detractor / passive / promoter, follow-up prompts, stored answer + metadata | API |
| T12 | Validation errors visible (required, invalid email, NPS required) | screenshot |
| T13 | Logic survives editor Save → reload (rules, groups, actions) | editor screenshot, API |
| T14 | AND/OR logic configuration in the editor | screenshot |
| T15 | Desktop and mobile (390 px) respondent runs | screenshots |
| T16 | Phase 1 demo survey regression: navigation, validation, previous submit protection | log |
| T17 | No duplicate answer records / no extra response rows per session | API row count |
| T18 | Successful completion | screenshot + API |

## 7. Status vocabulary
PASS (executed and observed) · FAIL · PARTIALLY SUPPORTED · NOT TESTED · NOT DEPLOYED (production).

## 8. Actual vs planned (recorded after implementation)
| Planned | Actual |
|---|---|
| `tests/phase2-flow-parity.test.ts` | Not created. Frontend/server parity is covered by `server/tests/survey-termination.test.ts` plus real-API tamper checks (T-API below). |
| `server/tests/phase2-termination.test.ts` | Implemented as `server/tests/survey-termination.test.ts` (Prisma mocked, like the other server tests). |
| `getRandomizedQuestionOrder`, `findMatchingTermination`, `NPS_OPTIONS` | Implemented under the names `applyQuestionOrderRandomization` / `applyRandomization`, `findServerTermination`, `buildNpsOptions`. |
| Rules attach to any block | A rule is evaluated per **carrier block** (one `logic` object per block). Page-level rules are expressed on a block of the trigger page; a block with no conditions fires unconditionally when its page is left. |
| `terminated` excluded from Summary aggregates | Done through an opt-in server flag `GET /surveys/:id/responses?includeTerminated=true` (default list unchanged) and a status filter in the editor. |
| – | Added `tests/phase2-response-mapper.test.ts` after the real-browser run exposed that `dbSurveyResponseToSurveyResponse` dropped `status` (see summary, defects fixed). |
