# Final Test Report (Phase 5)

All results below were **executed locally** on 2026-12-21 against the local API (`:3011`), Vite (`:8080`) and local MySQL. Nothing was run against staging (none exists) or production.
"Pre-existing" = already failing / erroring at `HEAD 72b8fd0`.

## 1. Quality gates vs. baseline

| Check | Baseline (start of Phase 5) | Now | Notes |
|---|---|---|---|
| Frontend tests | 313 pass / 2 fail | **313 pass / 2 fail** (75 files) | the 2 failures are pre-existing stale assertions (§4); no frontend runtime code changed in Phase 5 |
| Server tests | 166 pass / 1 fail | **195 pass / 0 fail** (38 files) | +28 new (`phase5-security.test.ts`), F-13 failure fixed |
| Frontend TypeScript (`tsc -p tsconfig.app.json`) | 99 errors | **15 errors** | 0 new vs `HEAD` (HEAD = 101); 84 removed with **type-only** edits (`src/types/*`, 4 casts in `question-normalization.ts`) |
| Server TypeScript | 0 | **0** | |
| ESLint | 68 problems | **64 problems** (42 errors, 22 warnings) | 4 `prefer-const` fixed; Phase 4 evidence scripts excluded from lint; nothing suppressed in product code |
| Frontend build | passes | **passes** | chunk-size warning only (pre-existing) |
| Server build (`tsc`) | passes | **passes** | |

Remaining 15 TypeScript errors (all pre-existing, none runtime-relevant): `QuestionCard` prop typing (3), `SurveySidebar` `defaultOpen` prop, `AnswersTab` prop, `ComputedFieldsCard` value type, `FormSettingsCard` union, `expression-runtime` return type, `CustomDomainRoutePage`, `PublicSurvey` Json-typed settings (5). They need component-level refactors, which is outside "no risky refactoring".

## 2. Server automated tests (new in Phase 5: 28)

`server/tests/phase5-security.test.ts`: session-token rules (challenge / scoped / expired / wrong secret / `alg=none`), CORS origins (explicit only, no wildcard, legacy fallback + warning, preflight, rejected origin, exposed headers), security headers, liveness vs readiness (DB down → 503 generic), rate-limit classroom scenario, session flood, response-id cap, strict unlock limit, headers, overrides, `X-Forwarded-For` hop handling, limiter memory ceiling.

## 3. Real-HTTP / browser evidence

| Test | Result |
|---|---|
| Server validation probe, enforce (34 cases, groups 1–3) | **identical to Phase 4 "after"** (`evidence/enforce_group*.json`) |
| Same probe in `monitor` mode (17 cases, second API instance) | all accepted (201), **14** `[answer-validation:monitor]` log lines, no personal data in them (`evidence/monitor_mode_log_excerpt.txt`) |
| Rate-limit probe | 500 events / 50 sessions: 0 false 429; 125-event single-session flood: 120 × 404 then 5 × 429 (404 = non-existent code, only the limiter is exercised); unlock: 10 then 2 × 429; spoofed `X-Forwarded-For` does not change the bucket |
| Local CORS | allowed origin 204 + credentials; `https://evil.example.com` 403; production-mode instance with `ALLOWED_ORIGINS=https://staging.example.com`: staging 200, production Vercel origin **403**, HSTS present |
| `/api/health/ready` against the real local MySQL | 200 `{"status":"ok","database":"ok"}` |
| Respondent request count (6-page survey) | 1 GET + 1 session + 10 insight events + 1 submit |
| **Browser Back / Forward** (NPS survey) | the app does not push a history entry per page (history length unchanged by Start / Next). Back from page 2 leaves the survey (previous history entry). Forward returns to the welcome card; **Start survey resumes at "Page 2 of 3, 67 %" with saved answers**; Previous shows page 1 with score 9 selected and the follow-up text intact |
| NPS flow | promoter 9 with **required** follow-up: Next blocked until text entered; passive 7 with optional follow-up: passes; Submit → "Response submitted" |
| Duplicate submission | replay of the same `responseId` + valid token → **400 "Response has already been submitted"** |
| Tampered token | replay with a forged `x-response-session-token` → **403** |
| Mobile 390×844 (NPS respondent) | `scrollWidth = 390`, 0 elements beyond the right edge, readable layout (`screenshots/01-respondent-nps-mobile-390.png`) |
| Backup / restore **procedure** (local) | `mysqldump --single-transaction` of the local DB (587 KB) restored into a scratch database: Survey 15/15, SurveyResponse 154/154, User 7/7, SurveyInsightEvent 521/521, recordings 0/0, id checksum identical; scratch DB dropped |

## 4. The 2 failing frontend tests (pre-existing, analysed)

| Test | Cause | Decision |
|---|---|---|
| `question-inline-editor › renders a non-interactive respondent answer sketch for text blocks` | asserts the label "Respondent answer field"; the editor renders "Short answer preview" (UI wording changed in an earlier upstream commit) | not touched: updating the expectation is a product-wording decision |
| `responses-layout › does not render the old responses hero or insights-rail controls in summary mode` | asserts container class `max-w-6xl`; the Answers tab now uses the `full` width (`max-w-none`) | not touched, same reason |

Both are stale expectations, not regressions: they fail identically at `HEAD`.

## 5. NOT TESTED / BLOCKED (need the owner's sign-in)

Answers tab desktop + 390 px, real CSV download, NPS editor edit-save-reload and analytics, logic-editor warnings / AND-OR groups / save-reload, bulk delete with disposable data, all editor (builder) scenarios (create / edit / every question type / randomization settings / validation warnings), editor on mobile, existing-survey regression in the editor. **No substitute evidence was fabricated.** See `PENDING_ITEMS_CONSOLIDATED.md` P3-1 … P3-5.

Note: the `monitor`-mode probe stored a few deliberately malformed bodies (e.g. `answers` as a string) in the local database — the expected behaviour of monitor mode and one reason it is only a short observation window.

## 6. Counts of local test data

The local test survey `Phase 3 – Randomization & Flow Test` now holds > 100 responses created by probes; they are fictional local data. No existing survey or response was deleted or reset.
