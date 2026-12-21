# Integration Test Report (Phase 3)

Environment: local only. Frontend `:8080` (Vite), API `:3011` (Express + Prisma), local MySQL. Browsers: the Cursor in-app browser (desktop and a 390 × 844 emulated phone) and an isolated Playwright browser. Production was **not** contacted and its database was **not** accessed. Nothing was committed, pushed or deployed.

Labels: **PASS** · **FAIL** · **PARTIALLY SUPPORTED** · **NOT TESTED** · **BLOCKED**. “Unit” = automated test; “Browser” = executed against the real local app; “DB” = row inspected in the local database; “Real API” = real HTTP request to the local API.

## 1. Test data

* Separate Phase 3 surveys (never the Phase 1 / Phase 2 surveys): *NPS Test* (`7NfHRbzPYsA`) and *Randomization & Flow Test* (`0kG4QaGRMVs`), created via the real API. All respondents fictional.
* Response rows of the flow survey now: 6 `submitted`, 5 `terminated` (plus drafts that are never listed).
* Existing Phase 1 / 2 demo surveys and their responses were not modified.

## 2. Skip and termination edge cases (frontend and server)

| # | Case | Evidence | Result |
|---|---|---|---|
| 1 | Forward skip to a **question** (ROUTE = “Skip to the final questions” → `TARGET`) | Browser + DB: stored answers contain ROUTE and TARGET only; the skipped `NUM`/`MULTI` questions are absent | PASS |
| 2 | Forward skip to a **page** | Unit (`survey-flow`, Phase 2 + 3) and Phase 2 browser run | PASS |
| 3 | Multiple rules on one page, AND / OR / condition groups | Unit; Phase 2 browser run | PASS |
| 4 | Operators `is empty`, `is not empty`, `>`, `>=`, `<`, `<=` | Unit; numeric `>100` verified in the browser (cups = 500 → terminated) and by real API | PASS |
| 5 | Hidden **required** question never blocks Next / Submit | Unit; the required `TARGET` question is reached only through the skip and the respondent could submit | PASS |
| 6 | Skipped question with an existing answer → answer not submitted | Unit (`getSubmittableAnswers`); DB response 2 has no `NUM` answer | PASS |
| 7 | Previous after branching follows the path actually taken | Unit; Phase 2 browser run | PASS |
| 8 | Refresh after branching / after termination | Browser: the termination end screen is restored after refresh (no Next/Submit); the same draft response id and order are restored after refresh | PASS |
| 9 | Termination from a choice (“Screen me out”) – desktop and 390 px | Browser + DB: `status = terminated`, `metadata.termination.title = “Screened out”` | PASS |
| 10 | Termination from a number (> 100 cups) | Browser + DB: `terminated`, title “Too many cups” | PASS |
| 11 | A terminated response is never a normal completed response | DB: status `terminated`; not in Summary, CSV, NPS, notifications (§4) | PASS |

## 3. API tampering and duplicate submissions (Real API, local server)

| # | Request | Expected | Actual | Result |
|---|---|---|---|---|
| T1 | Re-submit an already terminated response with non-matching answers | rejected | **403** `SURVEY_TERMINATED` | PASS |
| T2 | New session, claim `submissionMode: terminated` with answers that match no rule | rejected | **422** `NO_TERMINATION_RULE` | PASS |
| T3 | Normal final submit whose answers must terminate (cups = 500) | not stored as submitted | **403** `SURVEY_TERMINATED`; row stored as `terminated` | PASS |
| T4 | Same response again with clean answers after it was terminated | rejected | **403** `SURVEY_TERMINATED` | PASS |
| T5 | Clean final submit | accepted | **201**, `status = submitted` | PASS |
| T6 | Duplicate final submit of the same response | rejected | **400** | PASS |

The public write endpoints are rate limited (30 requests / 5 minutes / IP). During the run the limit returned **429**; the local API was restarted to reset the in-memory counter and the requests were repeated – this is expected protection, not a defect.

## 4. Counters and populations (real application functions on real DB rows)

Flow survey (11 non-draft rows):

| Counter | Value | Correct population? |
|---|---|---|
| Rows in Submissions table | 11 | submitted + terminated |
| Completed (Summary, charts, CSV, NPS) | 6 | submitted only |
| Terminated | 5 | shown in the Submissions table with a Terminated status; “screened out” line in the Summary |
| Partial / draft | 0 / never listed | – |
| Completion rate helper | 54.5 % (6 ÷ 11) | terminated lowers it, never raises it (helper; not shown in the UI) |

CSV produced by `buildResponsesCsv` from those rows contains **no** answer of any terminated respondent: `ROUTE` shows `Normal 5` + `Skip to the final questions 1` and no “Screen me out”; `NUM` shows only `20 ×3` and `50 ×2`, not the `500` of the screened-out respondents. PASS.

NPS survey: see `NPS_AND_RANDOMIZATION_TEST_REPORT.md` (NPS-A 20, NPS-B 0, matching the hand calculation).

## 5. Consumers of terminated responses

See `EXPORT_AND_AUTOMATION_AUDIT.md`: 19 consumers, each with its behaviour and evidence (unit / server test, real API, or code reading). One row (individual submission detail / download) was not exercised in a signed-in browser.

## 6. Desktop and mobile

| Check | Desktop | 390 px mobile |
|---|---|---|
| Termination end screen | PASS (`01-termination-screen-desktop.png`) | PASS (`05-termination-mobile.png`) |
| NPS passive follow-up | PASS (`02-…desktop.png`) | PASS (`03-…mobile.png`, 0–10 wraps to two rows, no horizontal overflow) |
| Randomized group | PASS (two sessions, see NPS/randomization report) | PASS (`04-randomized-group-mobile.png`) |
| Required NPS follow-up blocks Next | PASS (`06-…desktop.png`) | not separately recorded |
| Signed-in Answers tab, Submissions table, filters, sorting, pagination, empty states, CSV download | **BLOCKED** | **BLOCKED** |

## 7. Blocked / not tested (honest list)

The signed-in browser session was lost after the local API had to be restarted to reset the rate limiter; the account password is not available to the agent and no token was forged. Therefore these were **not executed in a browser**:

* Answers tab visual check: Summary counters, NPS card, Submissions table with the Terminated badge, filter / sort / pagination / empty states – verified instead by the Phase 3 server-side-rendered component tests (Summary card, Submissions table, empty states) and by running the real processing functions on the real database rows (§4).
* Real CSV download in the browser – the file content was produced by the same function the button calls (§4).
* Editing an existing NPS question in the editor, save and reload – **BLOCKED**.
* The new editor warning for rules without conditions – covered by a unit test (`validateLogicConfiguration`); not seen in the editor UI.
* Webhook / automation execution – there is nothing to execute (configuration only).

## 8. Regression – full suites

| Check | Result | Classification |
|---|---|---|
| Frontend `vitest` | **306 passed / 2 failed** (308) | the 2 failures are pre-existing: `question-inline-editor`, `responses-layout` (expects `max-w-6xl`, the layout uses `max-w-none`). Unchanged by Phases 2–3 |
| Server `vitest` | **127 passed / 1 failed** (128) | pre-existing: `config.test.ts` (expects only `https://app.example.com`, config also adds `https://open-survey-builder.vercel.app`). Unchanged |
| New Phase 3 tests | frontend **72** (3 files: legacy 35, consumers 31, parity 6) + server **14** = **86, all PASS** | new, passing |
| Phase 1 and Phase 2 tests | all still pass (they are part of the 306 / 127) | no regression |
| `tsc` frontend | 99 errors | same count as before Phase 3 – all pre-existing (type-inference problems in untouched code paths such as `PublicSurvey.tsx` line 112 / 593, `AnswersTab.tsx` line 270, `CustomDomainRoutePage.tsx`) |
| `tsc` server | 0 errors | clean |
| `eslint` (whole repo) | 68 problems (46 errors, 22 warnings) | pre-existing, in unrelated files. The files created or changed in Phase 3 have **no** lint findings |
| `vite build` / server `tsc` build | both succeed | – |

No failing test was hidden, deleted, skipped or weakened. Fixed in this phase: none of the three pre-existing failures (out of scope; they predate Phase 0 and are listed for Phase 4). Remaining: those three.

## 9. Bugs found and fixed in Phase 3

| # | Bug | Fix |
|---|---|---|
| C1 | A survey with only terminated responses showed an empty page and hid the Submissions table | Table shows whenever there are non-draft rows; explanatory empty state |
| C2 | “Last received” used the *oldest* response | uses the newest; terminated count shown separately |
| C3 | CSV: quotes not escaped, formula injection possible, NPS had no summary | hardened + NPS summary rows |
| D1 | Terminated rows could never be bulk-deleted | delete covers `submitted` and `terminated` (never drafts) |
| D2 | A terminated respondent counted as a drop-off in form insights and could be inferred as “completed” | new `form_terminate` event, excluded from drop-off |
| A2 | Rules that jump / terminate without conditions apply to everyone, silently | editor warning added (rule untouched) |

Test-authoring mistakes fixed along the way (not product bugs): a wrong expected NPS value in my own test, and a wrong expected status for the tampered-submit server test (the real, correct behaviour is 403).
