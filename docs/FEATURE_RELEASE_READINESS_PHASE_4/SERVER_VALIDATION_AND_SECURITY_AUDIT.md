# Server-side Validation & Security Audit

Date: 2026-12-21 · All checks below ran against the **local** API (`:3011`, local MySQL) or in tests. Nothing was run against production. No secret values appear in this document.

## 1. Server-side validation and data integrity

### 1.1 What was wrong (verified by a real-API probe BEFORE any change)

The probe (`evidence/server_validation_probe.py`, results in `evidence/probe_before_group*.json`) posts to `POST /api/surveys/respond` with a real response-session token on the fictional Phase 3 flow survey (`0kG4QaGRMVs`: required questions, a hidden-required question shown by `show_block`, skip-to-page / skip-to-question rules, a terminate rule).

| Requirement | Before | Finding |
|---|---|---|
| Required questions validated server-side | `[]`, a missing required answer, a blank string → **201 stored as "submitted"** | **FAIL** (F-01) |
| Hidden questions cannot bypass visibility | answer for a hidden question → 201, stored | **FAIL** |
| Skipped-page answers not stored as valid | answers of skipped pages injected → 201, stored | **FAIL** |
| Terminated respondents cannot submit normally | 403 `SURVEY_TERMINATED` | PASS (Phase 2/3) |
| Tampered termination rejected | 422 `NO_TERMINATION_RULE` | PASS (Phase 2/3) |
| Duplicate submissions rejected safely | same response twice → 400 "already submitted" (unit-tested); duplicate *entries* for one question → stored twice | partial |
| Invalid question ids / answer formats | unknown ids, `answers:"string"`, objects of unknown shape, `abc` for a number → **201 stored** | **FAIL** |
| Malformed envelope | numeric `surveyId` / object `responseId` → **500** | **FAIL** (F-07) |
| Ownership / authorization | session token of another response → 403; no token → 403; owner endpoints without token → 401 | PASS |
| Token confusion | response-session JWT used as a login Bearer → **500** on `/api/auth/profile` | **FAIL** (F-02) |

### 1.2 What was changed

| File | Change |
|---|---|
| `server/src/lib/answer-validation.ts` (new) | `checkFinalSubmission(survey, answers)`: shape/size checks, duplicate collapse (last wins), drops unknown / hidden / skipped-page / content-block answers, required + format validation mirroring `src/lib/answer-values.ts` (number range, text length, email, phone, URL, date, time, matrix rows, ranking completeness, NPS score + required follow-up), `disable_completion` enforcement, rollout flag `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` |
| `server/src/lib/survey-flow.ts` | `walkSurvey()` exposes the visited pages/visibility (termination logic unchanged and re-verified) |
| `server/src/controllers/survey.ts` | `submitResponse`: type guards for `surveyId`/`responseId` (400, not 500); validation on **final** submissions only (existing-response path and create path); answers stored are the cleaned list. Partial and terminated submissions are unchanged. `getSurveyByPublicCode` no longer returns `userId`, `teamId`, `notifications`, `automationRules`, `retention` |
| `server/src/middleware/auth.ts` | `auth` / `optionalAuth` accept only JWTs carrying a string `userId` |
| `server/src/middleware/rate-limit.ts` | expired buckets are swept once > 5000 clients are tracked |
| `server/src/app.ts` | CORS `allowedHeaders` now includes `x-response-session-token` |

No schema or migration change. Stored responses are never rewritten; only new final submissions are cleaned.

### 1.3 Behaviour of the new API responses

| Case | Status | Body |
|---|---|---|
| Missing/invalid required or formatted answer | 422 | `{message, code:"VALIDATION_FAILED", issues:[{questionId, message}]}` |
| `answers` not a list, entry without id, unknown value shape, > 5000 entries, string > 200 000 chars | 400 | `code:"INVALID_ANSWERS"` |
| `disable_completion` rule matches | 422 | `code:"COMPLETION_DISABLED"` |
| Non-string `surveyId` / `responseId` | 400 | `code:"INVALID_REQUEST"` |
| Everything else | unchanged | |

### 1.4 Real-API results AFTER the change (`evidence/probe_after_group*.json`)

| Case | Before | After |
|---|---|---|
| V01 valid normal path | 201 | 201, stored `ROUTE, NUM, MULTI` |
| V02 valid skip path | 201 | 201, stored `ROUTE, TARGET` |
| V03 valid walk path (hidden-required shown) | 201 | 201, stored 5 answers incl. hidden-required |
| R01–R05 required missing / blank / empty list | 201 | **422** `VALIDATION_FAILED` with the exact question ids |
| H01 hidden question answered | 201 stored | 201, hidden answer **dropped** |
| S01 skipped-page answers injected | 201 stored | 201, skipped answers **dropped** (stored `ROUTE, TARGET`) |
| S02 skip path, target missing | 201 | **422** |
| F01 invalid number | 201 | **422** "Enter a valid number." |
| F02 unknown question id | 201 stored | 201, unknown id **dropped** |
| F03 `answers` is a string | 201 | **400** |
| F04 entry without `questionId` | 201 | **400** |
| F05 object of unknown shape | 201 | **400** |
| F06 duplicate entries | 201 (both stored) | 201, collapsed (last wins) |
| T01 answers that must terminate (normal submit) | 403 | 403 (unchanged) |
| T02 claimed termination without a rule | 422 | 422 (unchanged) |
| E01 numeric `surveyId` | **500** | **400** |
| E02 object `responseId` | **500** | **400** |
| E03 unknown survey | 404 | 404 |
| A01–A04 cross-session / no-token access | 403 | 403 |
| U owner endpoints without token (6 probes) | 401 | 401 |
| U response-session token as Bearer (`/auth/profile`) | **500** | **401** |

Also verified through the real UI: a respondent completing the Phase 3 flow survey on desktop and on mobile (including `Previous`, refresh-restore and a retry after a 429) was accepted and stored by the new validation.

### 1.5 Client / server consistency

`tests/phase4-server-validation-parity.test.ts` runs the **browser** functions (`computeNavigationPath`, `getActiveQuestions`, `getFirstValidationError`, `getSubmittableAnswers`, `isCompletionDisabledForAnswers`) and the **server** function on the same surveys and answers and requires the same accept/reject decision, the same first error (question id + message) and the same stored answer set — hand-written cases plus 500 seeded random surveys (>300 compared, >20 accepted and >20 rejected so the comparison is not vacuous). A mutation check (disabling required enforcement on the server) makes 3 of its tests fail, proving the test detects drift.

Known, intentional differences: the server drops answers for unknown ids and for `::followup` keys of non-NPS questions (the browser keeps them); the server rejects structured values with an unknown shape (the browser never produces them).

### 1.6 Compatibility of existing data

* Existing responses are untouched and remain readable (no migration, no rewrite; read paths unchanged — `server/tests/surveys.*`, `response-deletion` and `phase3-terminated-consumers` suites pass).
* The real "Complete Controls Demo" survey (local copy of 42 questions, 15 question/input types incl. matrix, ranking, file upload, Likert, date/time/URL/email/phone) was checked **offline** (read-only) with a full valid answer set: accepted, 22 answers kept, 6 dropped as belonging to hidden/skipped branches; with no answers: rejected with 5 issues. (`evidence/offline_demo_survey_check.ts`.) The demo survey in the browser was deliberately not opened, to avoid writing insight events to it.
* Sparse/legacy shapes are unit-tested: no logic, legacy `conditionalLogic`, legacy `jump_to_page`, unknown question types, hidden/calculated fields, missing `options`/`isRequired`.

## 2. Security and production-configuration audit (read-only)

Severity: **H** = fix/decide before production, **M** = should fix, **L** = hygiene. Status: FIXED (code in the working tree, not deployed), OPEN, DECISION.

| ID | Area | Finding | Sev | Status |
|---|---|---|---|---|
| F-01 | Data integrity | No server-side required/hidden/skipped/format enforcement | H | **FIXED** (§1) |
| F-02 | Auth | `auth` accepted any JWT signed with the secret (response-session tokens gave 500/identity confusion) | H | **FIXED** |
| F-03 | Public data | Public survey endpoint returned `userId`, `teamId`, notification recipients/templates, automation (webhook) rules and retention config to every respondent | H | **FIXED** (verified on the live local API: none of the 5 fields present; unit-tested) |
| F-04 | Availability | In-memory rate-limit map never evicted | M | **FIXED** (sweep above 5000 entries; unit-tested) |
| F-05 | CORS | Header `x-response-session-token` (sent by the respondent app) was not in `allowedHeaders`; harmless with the same-origin Vercel rewrite, but breaks respondents if `VITE_API_URL` ever points at the API host directly | M | **FIXED** |
| F-06 | Hardening | No `Content-Security-Policy` / `Strict-Transport-Security` headers from the API (only `X-Frame-Options`, `nosniff`, `Referrer-Policy`) | L | OPEN (frontend headers belong in `vercel.json`; HSTS is added by Vercel/Railway edges — verify on staging) |
| F-07 | Robustness | Non-string ids → 500 | L | **FIXED** |
| F-08 | Availability / UX | Public write limiter = **30 requests / 5 min / IP** shared by `/respond`, `/response-session` and `/public/:code/insights`. One respondent uses ~8–12 of these. Observed in this phase: three respondent runs from one machine exhausted it and the UI showed "Submission failed — Too many requests" (retry worked after the window reset). Shared NAT (office, school, mobile carrier) will hit this. Behind Vercel → Railway, `trust proxy = 1` keys on the proxy hop, so real users may share **one** bucket (unverified; test on staging) | **H (decision)** | DECISION — raise/split the limit (e.g. separate bucket for insights) and verify which IP Express sees through the Vercel rewrite |
| F-09 | Rate limit | Limiter is per-process memory; correct only for a single API instance. Resets on every deploy | M | OPEN (acceptable at one Railway instance; Redis/db-backed if scaled) |
| F-10 | Secrets | `server/debug_token.js` (tracked) falls back to a documented placeholder secret and prints a signed token; production refuses placeholder secrets (`config.ts`), so impact is limited to a misleading file | L | OPEN (delete or untrack before release) |
| F-11 | Hygiene | Tracked empty `backup.sql`, tracked `.gitignore copia` | L | OPEN |
| F-12 | Config | `defaultProductionOrigins` always adds `https://open-survey-builder.vercel.app` in production, so a **staging** API would also accept the production frontend origin | M | OPEN (staging must be deployed with its own explicit origins; consider removing the default when staging exists) |
| F-13 | Test debt | `server/tests/config.test.ts` expects only `https://app.example.com` but the code (intentionally) also merges the production Vercel origin → the 1 pre-existing server test failure | L | OPEN (pre-existing, not weakened) |
| F-14 | Uploads | Recording upload: 50 MB cap, MIME allow-list, rate-limited, optional auth; avatar/branding uploads authenticated, rate-limited, served with `nosniff`; SVG sanitising is regex based (`sanitizeSvgContent`) — adequate for the common cases, but a maintained sanitiser is recommended (L). Files live under `UPLOADS_DIR` (`/data/uploads` volume in the Dockerfile) | — | OK; persistence of the Railway volume must be confirmed on staging |
| F-15 | Errors / logging | Controllers log only `[scope] message`; client receives generic messages; no token/password logging found (`rg console.*` over `server/src`) | — | OK |
| F-16 | Config | `JWT_SECRET` ≥ 32 chars and not a known placeholder is enforced in production; `DATABASE_URL`/`JWT_SECRET` required; `.env` files are git-ignored (only `.env.example` files tracked) | — | OK |
| F-17 | Health | `/health` and `/api/health` return `{status:"ok"}` only (no DB ping), so Railway health can pass while the DB is down | L | OPEN (optional DB-aware readiness endpoint) |
| F-18 | Deploy | Dockerfile runs `prisma migrate deploy` on every start; Phase 4 adds **no** migration, so a Phase 4 deploy cannot alter the schema | — | OK |
| F-19 | Files | Express JSON body limit 10 MB applies to unauthenticated `/respond`; the new validator caps entries (5000), string length (200 000, data-URLs exempt), array sizes (1000), files per answer (50) | L | OK |

### Environment variable requirements (names only)

| Where | Variable | Notes |
|---|---|---|
| API (Railway) | `DATABASE_URL`, `JWT_SECRET` | required; secret ≥ 32 chars in production |
| API | `NODE_ENV=production`, `PORT` | Dockerfile sets `NODE_ENV` |
| API | `FRONTEND_URL`, `ALLOWED_ORIGINS` / `CORS_ORIGINS` | exact origins, no wildcard |
| API | `UPLOADS_DIR` | must point at the persistent volume (`/data/uploads`) |
| API | `SMTP_*`, `PASSWORD_RESET_ENABLED` | optional |
| API | `SERVER_ANSWER_VALIDATION` | **new**, optional; `enforce` (default) / `monitor` / `off` |
| Frontend (Vercel) | `VITE_API_URL` | leave unset: same-origin `/api` is rewritten by `vercel.json` to the API host |

Values were not read or printed; only names/requirements from the repository templates and `config.ts`.

## 3. Residual risk

* Mirror drift between browser and server rules is the main new risk; it is covered by the parity/fuzz test but should be watched on staging in `monitor` mode before `enforce`.
* Date/time **min/max** options and `file upload` size/type are not enforced server-side (the browser validates them; the server validates formats only). Listed for Phase 5 hardening.
* reCAPTCHA / payment questions are stubs (known, out of scope).
