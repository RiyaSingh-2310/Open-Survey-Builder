# Final Production Audit Report

**Date:** 2026-12-16  
**Frontend:** https://open-survey-builder.vercel.app/  
**Backend:** https://api-production-ea2740da.up.railway.app  
**API base (frontend `VITE_API_URL`):** https://api-production-ea2740da.up.railway.app/api  

**Overall readiness:** Core create → publish → respond → view-answers lifecycle works in production. **Not fully security-ready for untrusted internet exposure** until the High published-UUID survey leak and related findings below are fixed and redeployed.

**Policy:** No production data was reset, truncated, or deleted. Dedicated audit records only. No secrets, passwords, or JWTs are recorded here. No unreviewed code changes were deployed during this audit.

---

## 1. Frontend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Vercel serves production site | **PASS** | `GET /` → HTTP 200; `server: Vercel`; `x-vercel-cache: HIT` |
| HTML / SPA shell loads | **PASS** | Title/app shell render; no blank document |
| JS asset loads | **PASS** | `/assets/index-B4v7Bgjx.js` → 200 (~155 KB) |
| CSS asset loads | **PASS** | Matched CSS asset → 200 (~79 KB) |
| Production API URL in bundle | **PASS** | Built JS contains exactly `https://api-production-ea2740da.up.railway.app/api`; **no** `localhost` / `127.0.0.1` |
| Nested route refresh (SPA rewrite) | **PASS** | Hard load `/survey/:id`, `/dashboard`, `/p/:code`, `/login` → 200 HTML |
| Relative `/api` on Vercel | **PASS (expected)** | `GET https://open-survey-builder.vercel.app/api/health` returns SPA HTML, not Railway JSON — browser must use absolute Railway URL (verified in bundle) |

---

## 2. Backend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Railway API reachable | **PASS** | Host responds |
| Health endpoint | **PASS** | `GET /health` → 200 `{"status":"ok"}` (~0.5–0.6s) |
| `/api/health` | **N/A** | Health is mounted at `/health`, not `/api/health` (`server/src/app.ts`) |
| Auth / survey API under `/api` | **PASS** | Browser + curl: profile, surveys, public, respond |
| CORS allow Vercel origin | **PASS** | Preflight / responses include `access-control-allow-origin: https://open-survey-builder.vercel.app` |
| CORS deny foreign origin | **PASS** | `Origin: https://evil.example` OPTIONS → 403 |
| Env vars present (names only) | **PASS** | Per deploy status: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `UPLOADS_DIR` |
| Capabilities (Google / SMTP) | **PASS (documented off)** | `googleAuth.enabled=false`; `passwordReset.enabled=false` (SMTP); Google button disabled in UI |

---

## 3. Database connectivity

| Check | Result | Evidence |
|-------|--------|----------|
| App ↔ MySQL (Railway) | **PASS** | Authenticated list/create/update/respond; counts grow |
| Direct `mysql` CLI / `railway` CLI from this host | **BLOCKED** | `railway` CLI not on PATH; no interactive DB shell used (avoids exposing TCP proxy credentials) |
| Schema / migration | **PASS** (prior deploy) | `20260326120000_mysql_init` applied; no pending migrations at deploy |
| Persistent uploads volume | **PASS** (prior + this audit) | `UPLOADS_DIR=/data/uploads`; earlier `POST /api/upload` → 200 |
| Data after backend uptime / restarts | **PASS** | Surveys/responses still present after prior restart smoke and continued audit traffic |

### Count comparison (application-layer; non-destructive)

| Entity | Restore baseline (Phase 4 → Railway) | Observed during this audit |
|--------|--------------------------------------:|----------------------------:|
| User | 3 | ≥4 (Phase 4 users + audit registrations from earlier smoke; exact SQL COUNT **BLOCKED** without DB CLI) |
| Survey | 2 (+ smoke growth) | **5** via `GET /api/surveys` (auth) |
| SurveyResponse (audit survey `POpAofxBsMs`) | n/a (new) | **3** via Answers UI + `GET .../responses` |
| Team | 1 | **2** via `GET /api/teams` |

Dedicated audit survey: **Audit Lifecycle Survey Edited** / public code `POpAofxBsMs`.

---

## 4. API integration status

| Check | Result | Evidence |
|-------|--------|----------|
| Frontend → Railway API | **PASS** | Browser resource timings: `/api/auth/profile`, `/api/surveys/public/...`, `/api/surveys/.../response-session`, `/api/surveys/respond` on Railway host |
| Failed API requests (observed session) | **PASS** | No ≥400 Railway resource failures recorded on editor page performance entries at check time |
| Public respond | **PASS** | Browser submit → `/api/surveys/respond` **201** |
| Unauthorized profile | **PASS** | `GET /api/auth/profile` without token → **401** |
| Unauthorized responses list | **PASS** | `GET /api/surveys/:id/responses` without token → **401** |
| Invalid login | **PASS** | Wrong credentials → **400** |
| Short password register | **PASS** | Password `123` → **400** |

---

## 5. Authentication test results

| Test | Result | Notes |
|------|--------|-------|
| Registration | **PASS** | Earlier audit cycle: dedicated `*.example.test` user created (pending until admin approve) |
| Admin approval gate | **PASS** | First-user admin / pending approval behavior exercised in prior API smoke |
| Login | **PASS** | Phase 4 admin test account used in browser (credentials not logged) |
| Logout | **PASS** | Sign Out → `/login`; `sb_auth_token` / `sb_user` cleared |
| Session persistence | **PASS** | Nested refresh of `/survey/:id` restored editor while token present |
| Protected routes | **PASS** | Logged-out `/dashboard` redirects to `/login` |
| Unauthorized API access | **PASS** | Profile / responses without JWT → 401 |
| Invalid credentials | **PASS** | See §4 |
| Password validation | **PASS** | Min length enforced (short password rejected) |
| Profile retrieval | **PASS** | `GET /api/auth/profile` → 200 with authenticated session |
| Google sign-in | **PASS (disabled)** | Capability off; UI button disabled — not a runtime failure |
| Password reset | **BLOCKED** | Requires SMTP; capability reports disabled |

---

## 6. Survey lifecycle test results

Dedicated survey: **Audit Lifecycle Survey Edited** (`publicCode=POpAofxBsMs`).

| Step | Result | Notes |
|------|--------|-------|
| 1. Create survey | **PASS** | API + dashboard listing |
| 2. Edit survey | **PASS** | Title/description/questions updated; UI shows edited copy |
| 3. Add questions | **PASS** | text + multipleChoice + optional text |
| 4. Edit questions | **PASS** | “Audit Q1 edited?” visible in editor and public form |
| 5. Configure settings | **PASS** | Welcome / thank-you / settings tabs load (spot-checked) |
| 6. Save survey | **PASS** | Persisted across reload |
| 7. Publish survey | **PASS** | `isPublished=true`; public URL works |
| 8. Open public URL | **PASS** | `/p/POpAofxBsMs` loads questions |
| 9. Submit responses | **PASS** | Browser Submit → respond **201**; Answers count **3** |
| 10. Retrieve responses | **PASS** | Answers Summary + Submissions UI (“3 of 3 responses”) |
| 11. Verify in MySQL | **PASS (via API)** | Response rows returned by authenticated responses endpoint; direct SQL COUNT **BLOCKED** (no DB CLI) |
| All question types | **FAIL (incomplete)** | Only **text** + **multipleChoice** exercised end-to-end. Other types (rating, file, matrix, etc. if present) **not executed** |
| Conditional logic | **BLOCKED / NOT RUN** | No conditional-logic configuration exercised on production in this audit |

---

## 7. Database integrity results

| Check | Result | Notes |
|-------|--------|-------|
| Tables / relationships usable | **PASS** | CRUD through Prisma/API succeeds |
| Existing users / surveys / responses preserved | **PASS** | Phase 4 restored rows still present; audit rows additive only |
| Team / permission records | **PASS** | Teams list returns 2; mutate ownership IDOR checks previously returned 403 for foreign survey |
| Foreign keys / indexes | **PASS** (schema) | Defined in Prisma MySQL migration; live `SHOW INDEX` **BLOCKED** without DB CLI |
| Non-destructive policy | **PASS** | No truncate/drop/overwrite |

---

## 8. Security findings

Executed live checks + static review (`server` / Vite React). Severities from code review; production confirmation called out where tested.

| Severity | Finding | Status |
|----------|---------|--------|
| **High** | Unauthenticated `GET /api/surveys/:id` returns full **published** survey (questions, `publicCode`, `userId`) without `sanitizeSurveyForClient`. Public code endpoint already reveals `id`, so UUID fetch is trivial. **Confirmed in production** (200 + question payload). | **OPEN** — fix not deployed |
| **Critical** (code) | Survey form password protection: `prepareSurveySettingsForStorage` unused; plaintext password path / ineffective hash gate | **OPEN** — not re-proven with a password-gated survey in this pass |
| **Medium** | Thank-you / prototype `href` not scheme-validated (`javascript:` XSS risk for respondents) | **OPEN** |
| **Medium** | In-memory rate limits + no `trust proxy` → weak multi-instance / proxied IP throttling | **OPEN** |
| **Medium** | Account password policy: 6-char minimum, no complexity | **OPEN** (min length still rejects empty/very short) |
| **Low** | Client-settable `publicCode`; reset tokens stored plaintext (when SMTP enabled) | **OPEN** |
| **Info / ops** | MySQL TCP proxy publicly advertised by Railway (`*.proxy.rlwy.net`) increases credential-exposure risk if DB password leaks — prefer private networking only | **OPEN** (ops) |
| JWT auth required on mutate/list | **PASS** | Bearer JWT; production weak-secret rejection in config |
| Password hashing (accounts) | **PASS** | bcrypt on account passwords (code + login behavior) |
| IDOR on responses / mutate | **PASS** (spot) | Unauth responses 401; prior foreign-owner mutate → 403 |
| CORS | **PASS** | Exact Vercel origin allow; foreign origin denied |
| SQL injection | **PASS** (design) | Prisma parameterized queries; no raw string SQL exercised with payloads |
| XSS (answer text) | **PASS (likely)** | React text rendering; script-like answers stored without HTML execution observed |
| File upload validation | **PASS** (prior smoke) | Multer MIME/size limits; avatar upload 200 |
| Secrets in frontend bundle | **PASS** | Only public API base URL; no JWT/DB secrets in JS |
| Rate limiting present | **PASS (partial)** | Auth / public-write / upload limiters exist; effectiveness limited (see Medium) |

**Fixes proposed (not deployed — awaiting review):**

1. For unauthenticated `getSurveyById` on published surveys: return the same sanitized public shape as `getSurveyByPublicCode`, or require auth + ownership for full record.  
2. Call `prepareSurveySettingsForStorage` on create/update; never store plaintext form passwords.  
3. Validate redirect/prototype URL schemes (`http:`/`https:` only).  
4. Set Express `trust proxy` appropriately on Railway; consider shared-store rate limits if scaling instances.

---

## 9. Performance findings

| Check | Result | Notes |
|-------|--------|-------|
| Frontend TTFB | **PASS** | ~0.16–0.34s for HTML from Vercel (BOM) |
| JS download | **PASS** | ~0.21s for main bundle |
| API health latency | **PASS** | ~0.5–0.6s (Railway cold/network from auditor) |
| Public survey API | **PASS** | ~0.55–0.89s sampled |
| Server logs / memory | **BLOCKED** | No Railway dashboard log/metrics access from this session |
| Upload persistence | **PASS** | Volume configured; prior upload smoke 200 |
| API error shape | **PASS** | JSON errors for auth/validation; HTML Express 404 for unknown paths |

---

## 10. Browser console / UI

| Check | Result | Notes |
|-------|--------|-------|
| Site loads / no blank screens | **PASS** | Landing/login/dashboard/editor/public form |
| Navigation | **PASS** | Dashboard ↔ editor ↔ Answers ↔ public |
| Missing assets | **PASS** | JS/CSS 200 |
| Console errors | **PASS (observed)** | No failed Railway resources on checked editor load; full DevTools console dump not exported |
| Desktop layout | **PASS** | Dashboard, editor, Answers usable |
| Mobile / narrow viewport | **PASS** | Public form interactive at 390×844 emulation; login form usable |
| SPA vs API confusion | **PASS** | Absolute Railway API used; same-origin `/api` correctly SPA-only |

---

## 11. Fixed bugs (this audit)

| Item | Result |
|------|--------|
| Code fixes applied & deployed during this audit | **None** |
| Prior Phase 5A “Preparing…” race | Already addressed in deployed build (public form progresses to submit) |

Security fixes listed in §8 are **identified only**. Do **not** auto-deploy until reviewed.

---

## 12. Remaining issues

1. **High:** Published survey UUID endpoint leaks full definition without auth sanitization (**production-confirmed**).  
2. **Critical/code:** Form password protection storage/hash path unused / ineffective.  
3. **Medium:** Redirect URL scheme XSS; rate-limit/`trust proxy` gaps; weak account password policy.  
4. **Incomplete E2E:** Not all question types; conditional logic **not run**.  
5. **Ops:** Direct MySQL count verification **BLOCKED** without Railway CLI; prefer private DB networking.  
6. **Capabilities off:** Google OAuth, password reset (SMTP), 2FA, payments, reCAPTCHA.  
7. **Docs drift:** `docs/PRODUCTION_DEPLOYMENT_STATUS.md` still says `VITE_API_URL` unset — **outdated**; live bundle is correct.

---

## 13. Exact manual actions (if any)

1. **Review & approve** security patches for `getSurveyById` sanitization and form-password hashing, then deploy Railway API (and frontend if thank-you URL validation is client-side).  
2. Optionally **update** `docs/PRODUCTION_DEPLOYMENT_STATUS.md` §7 to reflect that `VITE_API_URL` is now baked into production.  
3. Optionally re-link GitHub→Railway with root `server/` once healthchecks are stable.  
4. Optional: configure SMTP to enable password reset; keep Google OAuth off until implemented.  
5. Optional: restrict Railway MySQL TCP proxy / rotate DB credentials if the proxy was ever shared.

No further Vercel env change is required for API wiring — current production frontend already targets Railway `/api`.

---

## 14. Scorecard (executed only)

| Area | Result |
|------|--------|
| Frontend deployment | **PASS** |
| Backend deployment | **PASS** |
| Database connectivity (via app) | **PASS** |
| Direct DB CLI verification | **BLOCKED** |
| API integration FE↔BE | **PASS** |
| Authentication | **PASS** |
| Survey lifecycle (core) | **PASS** |
| All question types / conditionals | **FAIL / BLOCKED** |
| Database integrity (non-destructive) | **PASS** |
| Security (overall for public internet) | **FAIL** (High leak open) |
| Performance (smoke) | **PASS** |
| Browser E2E smoke | **PASS** |

**Verdict:** Production is **functionally usable** for authenticated survey building and public response collection against Railway MySQL. Treat as **not security-complete** until the High published-UUID leak (and recommended Critical form-password fix) are patched and redeployed after review.
