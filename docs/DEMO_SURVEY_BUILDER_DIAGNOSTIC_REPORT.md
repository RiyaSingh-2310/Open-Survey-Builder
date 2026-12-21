# Demo Survey Builder – Diagnostic Report

Date: 2026-12-21 · Branch: `main` · Last commit: `72b8fd0` (Key Oils specification)
Scope: why earlier survey-implementation work was not visible, and the current verified state of LOCAL and PRODUCTION.

> Every statement below is marked **Verified** (observed in this session) or **Not verified**. Nothing is claimed fixed unless it was re-tested.

## 1. Short answer – why the earlier work was not visible

| # | Root cause | Evidence | Status |
|---|-----------|----------|--------|
| 1 | **The Key Oils survey was never created.** The earlier task produced a specification document and two logic fixes, but creating the survey needs an authenticated session. No credentials existed in the conversation and the stored browser token had expired. | `docs/KEY_OILS_COMPLETE_SURVEY_SPECIFICATION.md` exists (commit `72b8fd0`); no survey-creation script/commit existed before this session. Production browser token `exp` was 2026-12-19 (expired). | Verified |
| 2 | **The local API server was not running**, so `http://localhost:8080` (Vite) could not log in or load surveys even though the frontend was healthy. | Port 3011 had no listener at the start of this session. | Verified |
| 3 | **`DATABASE_URL` host `localhost` fails with the Prisma MariaDB adapter** (pool error 45028). With `127.0.0.1` it works. | API failed to talk to MySQL until it was started with the host overridden to `127.0.0.1` (`.env` itself was not edited). | Verified |
| 4 | **The editor only saves on the Save button / API call.** Unsaved edits disappear on reload, which looks like "changes not applied". | Observed during editor tests. | Verified |
| 5 | **It was not a deployment problem.** The production bundle matches a local build of commit `753f5a9`. | Bundle hash comparison done earlier in this task. | Verified |

## 2. What was done / not done before this session

Done (committed): serial-number and bulk-insert fixes (`047edd7`), AND/OR logic fix (`753f5a9`), Key Oils specification (`72b8fd0`).
Not done: creating any survey from the specification, any live production test, any local end-to-end respondent run.

## 3. Environment checks

| Check | Result | Status |
|-------|--------|--------|
| Project is the right one on `localhost:8080` | Yes – Vite dev server for this repo, `/api` proxied to local API `:3011` | Verified |
| Git branch / tree | `main`; working tree has uncommitted changes from this session (see §7) | Verified |
| Frontend → API wiring | `src/lib/api` uses `/api`; `vite.config.ts` proxies to `:3011`; `vercel.json` rewrites `/api` to the Railway API | Verified (code) |
| Local login / dashboard / create / save / publish | Work (real API calls, data persisted in local MySQL) | Verified |
| Production site reachable | `https://open-survey-builder.vercel.app/login` loads | Verified |
| Production login / dashboard / survey creation | **Blocked – no valid credentials or session** | Not verified |
| Local vs production parity | Production runs commit `753f5a9`; local has additional uncommitted code (§7). They are **not** identical. | Verified |

## 4. Defects found while doing the real run (local)

| # | Defect | Severity | Local status |
|---|--------|----------|--------------|
| D1 | Hidden-field and calculated-field blocks were rendered to respondents as the text "This question type cannot be answered in the current build." (screenshot `local-21-BEFORE-FIX-system-blocks-visible.png`). | High (visible to every respondent) | **Fixed locally and re-verified**: blocks no longer render. |
| D2 | Hidden-field values (URL parameter / default) were never sent with a submission; the helper existed but was not called. | Medium | **Fixed locally and re-verified**: a response stored `metadata.hiddenFields = {"source":"demo-survey"}`. |
| D3 | Submitting with an invalid required question on an earlier page left the respondent on the last page with the toast "This field is required." and no navigation or question name. | High (respondent stuck) | **Fixed locally and re-verified**: jumps to the page and the toast names the question. |
| D4 | No field-level validation existed (min/max length, email/phone/URL format, number min/max). | Medium | **Added locally and re-verified** (browser + unit tests). |
| D5 | Logic conditions on numbers had no numeric operators ("greater than" etc.). | Medium | **Added locally and re-verified** (Rule 4 boundary 5/6). |
| D6 | `calculate` and `disable_completion` logic actions can be authored but are **not executed** by the respondent runtime (`automation-rules.ts` has no caller). | Medium | **Not fixed.** Reported as PARTIALLY SUPPORTED. |
| D7 | No real "terminate survey" action. Rule 5 is emulated (message + hidden questions); Submit stays available. | Medium | **Not fixed.** |
| D8 | Public write rate limit: 30 requests / 5 min / IP across session, insights, respond and unlock. Heavy testing from one IP produced "Submission failed – Too many requests" until the window reset. | Low | Not changed (design choice); consider raising or excluding insights. |
| D9 | Insights "Question drop-off" lists raw question IDs for blocks without text. | Low | Not changed. |
| D10 | YouTube embed iframe rendered (736×400) but stayed blank inside the Cursor browser; the audio element loaded fine. | Info | Could not confirm in a regular browser. |

## 5. Frontend / backend / deployment / configuration

- **Frontend:** healthy. Questions are stored as raw JSON, so new frontend fields (`minLength`, `maxLength`, `minValue`, `maxValue`, numeric operators) need **no backend or schema change**.
- **Backend:** healthy once started with a reachable DB host. Accepts the full demo survey (44 blocks), publishes, issues a `publicCode`, stores responses and metadata.
- **Deployment:** production frontend is current for `753f5a9` but does **not** contain the local fixes below. Nothing was deployed.
- **Configuration:** `DATABASE_URL` should use `127.0.0.1` for local development.

## 6. What still needs to be fixed / done

1. Provide a valid production login (or a fresh session) so the demo survey can be created and verified on production (§ functional report).
2. Review and approve the local code changes (§7), then deploy (steps in the functional report).
3. Decide whether to implement runtime execution of `calculate` / `disable_completion` / a real terminate action.
4. Consider relaxing the public write rate limit for insights events.

## 7. Uncommitted local changes (not deployed, not pushed)

`src/features/survey-editor/components/QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `src/features/survey-response/components/QuestionRenderer.tsx`, `lib/hidden-fields.ts`, `lib/question-visibility.ts`, `pages/PublicSurvey.tsx`, `src/lib/answer-values.ts`, `src/lib/question-normalization.ts`, `src/types/survey.ts`, new tests `tests/answer-validation.test.ts`, `tests/hidden-field-blocks.test.ts`, and `scripts/demo/build-demo-survey.mjs`.
Test suite: 166 passed, 2 failed. The 2 failures (`question-inline-editor`, `responses-layout`) are in files this work does not touch and were failing before.
