# Demo Survey – Functional Test Report

Survey: **Survey Builder – Complete Controls Demonstration** (spec: `DEMO_SURVEY_SPECIFICATION.md`)
Tested: 2026-12-21 · Browser: Cursor built-in Chromium (desktop viewport only)

Legend: PASS · FAIL · PARTIALLY SUPPORTED · NOT SUPPORTED · NOT TESTED

## 1. Environments

| | Local | Production |
|---|---|---|
| Frontend | `http://localhost:8080` (Vite, working-tree code) | `https://open-survey-builder.vercel.app` (commit `753f5a9` bundle) |
| API | `http://localhost:3011/api` → local MySQL `open_survey` | `https://api-production-ea2740da.up.railway.app/api` |
| Account | throwaway local account (not documented) | **none available – no credentials or valid session** |
| Survey id | `f240d669-2304-49e6-80e0-592d8d856396` | not created |
| Public URL | `http://localhost:8080/p/XN7NMn54-sw` | **not created** |
| Editor URL | `http://localhost:8080/survey/f240d669-2304-49e6-80e0-592d8d856396` | not created |

**Production result: BLOCKED.** The only stored production session token expired on 2026-12-19 and no credentials were given in this conversation. Nothing was created, changed, or tested on production, and no code was deployed. The production column below is therefore **NOT TESTED** for every feature, and no statement is made that local and production match (they do not: production lacks the local fixes in §5).

## 2. Local results

Method: the survey was created through the real API by `scripts/demo/build-demo-survey.mjs` (new survey, then published), opened in the editor, reloaded to confirm persistence, then completed in the browser as a respondent. Controls were driven by script (DOM events / real clicks) and checked by reading the page state, the browser draft, the API response and the database-backed Answers tab.

| Feature | Local | Evidence / note |
|---------|-------|-----------------|
| App opens, login, dashboard | PASS | `local-01`…`local-03` |
| Editor opens survey, titles/options/serial numbers persist after reload | PASS | `local-10`, `local-11` |
| Add a question and edit settings in the editor (real UI) | PASS | `local-05`…`local-09` (question added, Required toggled, state checked after reload) |
| Delete a question in the editor UI | NOT TESTED | menu item exists (`local-07`); not executed to avoid altering the demo survey |
| Short text, Long text | PASS | rendered; Full Name min length enforced; background text submitted |
| Email | PASS | `bad` → "Enter a valid email address." |
| Phone | PASS | `abc` → "Enter a valid phone number (7–15 digits, optional +)." |
| URL | PASS | `nope` → "Enter a valid URL starting with http:// or https://." |
| Min / max length | PASS (min), PARTIALLY TESTED (max) | min 2 verified in browser; max = `maxLength` attribute + unit tests, not typed past in browser |
| Date, Time | NOT TESTED | rendered in Section A, values not entered |
| Number + min/max | PASS (input), unit-tested (limits) | letters rejected in browser; 0–50 limits covered by `tests/answer-validation.test.ts` |
| Single choice (radio) | PASS | age range |
| Checkboxes (multi) | PASS | hobbies |
| Dropdown | PASS | education (native select) |
| Multi-select | PASS | technologies (checkbox list) |
| Linear scale 1–10 | PASS | skills |
| Star rating | PASS | work-life balance |
| NPS | PARTIALLY SUPPORTED | works as 0–10 linear scale; no dedicated NPS block |
| Matrix 5×5 | PASS | `local-24` |
| Ranking | PASS | up/down buttons reorder (`local-25`) |
| File upload | PASS | file attached in respondent UI; stored with response (file content storage not inspected) |
| Image selection | PASS | image on every option (`local-26`) |
| Audio block | PASS | element loaded, duration 1.55 s |
| Video embed | PARTIALLY SUPPORTED | iframe rendered; content blank in this browser, unverified elsewhere |
| Required fields | PASS | empty Full Name / age blocked submit |
| Multi-page navigation + progress bar (bottom) | PASS | "Page 5 of 5 – 100% complete" (`local-28`) |
| Jump to invalid question on earlier page | PASS (after fix D3) | toast names the question and page changes |
| Rule 1 age < 18 message | PASS | shows/hides when age changes (`local-23`) |
| Rule 2 Technology → tech question | PASS | |
| Rule 3 Other → "specify" input | PASS | |
| Rule 4 years > 5 | PASS | 5 hides, 6 shows |
| Rule 5 consent No | PARTIALLY SUPPORTED | message appears and two questions hide, reversible; **respondent can still submit** (`local-28`) |
| Rule 6 NPS < 5 | PASS | 4 shows, 5 hides |
| AND logic | PASS | years > 5 AND skills 8–10 |
| OR logic | PASS | NPS 0–4 OR balance dissatisfied; either alone is enough |
| Logic visible in editor | PASS | `local-32` shows WHEN/THEN for Rule 3 |
| Hidden field | PASS (after fix D1/D2) | not rendered; `metadata.hiddenFields.source = "demo-survey"` stored |
| Calculated field / `calculate` action | PARTIALLY SUPPORTED | block + action can be authored; runtime never executes them |
| `disable_completion` action | NOT SUPPORTED | authorable, no runtime caller |
| True terminate-survey action | NOT SUPPORTED | emulated only |
| Question randomization | NOT SUPPORTED | no option exists |
| Draft resume in the same browser | PASS | answers restored after reload |
| Submission | PASS | thank-you screen shown (`local-30`) |
| Response stored (API/DB) | PASS | `GET /surveys/:id/responses`: 1 response, status `submitted`, 18 answers, metadata incl. hidden field |
| Response visible in dashboard | PASS | Answers → Summary (views 1, starts 1, submissions 1, conversion 100%) and Submissions (1 of 1) (`local-31`) |
| Share / publish | PASS | published via API, public code issued, public URL serves the survey; Share panel opens (not captured) |
| Preview tab in editor | NOT TESTED | the public URL was used instead |
| Mobile viewport | NOT TESTED | |
| CSV export | NOT TESTED | |
| Public write rate limit | NOTE | 30 requests / 5 min / IP; heavy testing hit "Too many requests" once |

Unit tests: 166 passed, 2 failed (both pre-existing and unrelated: `question-inline-editor`, `responses-layout`).

## 3. Production results

Every row of §2: **NOT TESTED – blocked on credentials.** Only observed: the production login page loads.

## 4. Screenshots (`docs/demo-screenshots/`)
Editor: `local-01`…`local-13`, `local-31`, `local-32`. Respondent: `local-20`, `-22`…`-30`. `local-21-BEFORE-FIX-…` documents defect D1 before the fix.

## 5. What production would need (not done – requires your approval)

Production does not contain these local changes: numeric logic operators, min/max length & value validation, email/phone/URL format checks, system blocks hidden from respondents, hidden-field capture, jump-to-invalid-question.

1. Review `git diff` (files listed in the diagnostic report §7) and decide which changes to ship.
2. `npm test` (expect only the 2 known failures) and `npm run build`.
3. Commit on `main` and push; Vercel auto-deploys the frontend. **No Railway/API or database change is needed** (questions are stored as raw JSON).
4. After deploy, confirm the new bundle hash is served, then run `API_BASE=https://api-production-ea2740da.up.railway.app/api SB_EMAIL=… SB_PASSWORD=… node scripts/demo/build-demo-survey.mjs --publish` (credentials via environment only) to create the demo survey, and repeat §2 on production.
5. Without step 3 the demo survey can still be created on production today, but fields using the new validation/numeric rules would not be enforced there.
