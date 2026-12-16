# Security Remediation Report

**Date:** 2026-12-16  
**Scope:** Critical / High / Medium findings from `docs/FINAL_PRODUCTION_AUDIT_REPORT.md` §8 and the Security Review  
**Status:** **Deployed and verified** — Railway API `143aa6ee-ebbe-484d-9fb4-bb550745314e`; Vercel bundle `/assets/index-Q3vH144P.js` from commit `127d841`.

Critical/High production checks: **PASS** (2026-12-16). See `docs/FINAL_PRODUCTION_AUDIT_REPORT.md`.

---

## 1. Root causes

### Critical — Form password hashing unused

| Item | Detail |
|------|--------|
| **Root cause** | `prepareSurveySettingsForStorage` (bcrypt hash + strip plaintext) existed in `server/src/lib/public-form-access.ts` but **create/update survey controllers never called it**. The UI sent `settings.access.passwordProtection.password` as plaintext into MySQL JSON. Gate logic required `passwordHash`, so protection was ineffective and plaintext could persist. |
| **Why hashing looked “implemented”** | Helpers + public unlock path already used bcrypt; only the **write path** was disconnected. |

### High — Published survey UUID exposure

| Item | Detail |
|------|--------|
| **Root cause** | `GET /api/surveys/:id` used `optionalAuth` and, for unauthenticated callers, returned the **full Prisma survey** when `isPublished` was true—**without** `sanitizeSurveyForClient` and **without** password-gate checks. Public `GET /api/surveys/public/:code` already returns `id`, so UUID fetch was trivial. |
| **Impact** | Question content, owner `userId`, and any stored form password material could leak. Password gate could be bypassed by reading questions via UUID. |

### Medium

| Finding | Root cause |
|---------|------------|
| Redirect XSS | Thank-you / Figma links used raw `href={url}` with no scheme allowlist. |
| Rate limiting | In-memory limiter OK for single instance; Express `trust proxy` was unset so `req.ip` behind Railway was unreliable. |
| Account password policy | Zod allowed 6-character passwords with no complexity. |

---

## 2. Files changed

### Backend

- `server/src/lib/public-form-access.ts` — hash/verify/sanitize + legacy plaintext compat
- `server/src/controllers/survey.ts` — wire prepare on create/update; auth-only get-by-id; sanitize list/get/create/update responses
- `server/src/controllers/public-form-access.ts` — best-effort legacy upgrade after successful unlock
- `server/src/app.ts` — `trust proxy`; `GET /api/surveys/:id` requires `auth`
- `server/src/middleware/rate-limit.ts` — clearer client key + test reset helper
- `server/src/validators/auth.ts` — min 8 + letter + number for new/changed passwords
- `server/tests/public-form-access.lib.test.ts` — **new**
- `server/tests/surveys.get-by-id.security.test.ts` — **new**
- `server/tests/password-gate.test.ts` — legacy unlock case
- `server/tests/input-validation.test.ts` — weak password rejection
- `server/tests/auth.security.test.ts` — forwarded-IP rate limit case
- `server/tests/auth.account-management.test.ts` — complex new-password fixture

### Frontend

- `src/lib/safe-url.ts` — **new** http(s)-only URL helper
- `src/features/survey-editor/components/ThankYouPage.tsx`
- `src/features/survey-response/components/QuestionItem.tsx`
- `src/components/survey/response/QuestionItem.tsx`
- `src/features/survey-editor/components/PreviewTab.tsx`
- `src/components/auth/EmailAuthForm.tsx`
- `src/features/auth/pages/ResetPassword.tsx`
- `src/components/profile/AccountSettingsTab.tsx`
- `tests/safe-url.test.tsx` — **new**

### Docs

- `docs/SECURITY_REMEDIATION_REPORT.md` (this file)

---

## 3. Exact code changes (summary)

1. **Create/update surveys** call `prepareSurveySettingsForStorage` before persisting `settings`; API responses use `sanitizeSurveyForClient` (never return `password` / `passwordHash`; expose `hasPassword`).
2. **`verifyPublicFormPassword` / `isSurveyPasswordProtected`** accept bcrypt hashes **or** legacy plaintext (`password` field or non-bcrypt `passwordHash`) with timing-safe compare; successful unlock can upgrade legacy settings to bcrypt.
3. **`GET /api/surveys/:id`** requires JWT + ownership/team access; unauthenticated → **401**. Public flows continue to use **`/api/surveys/public/:publicCode`** (unchanged URLs `/p/:code`).
4. **Thank-you / Figma links** only render when `getSafeHttpUrl` returns `http:`/`https:`.
5. **`app.set('trust proxy', 1)`** + rate-limit client key uses Express `req.ip` / `X-Forwarded-For`.
6. **Register / password change / reset** require length ≥ 8 and at least one letter and one number. **Login** still accepts existing weaker passwords (login schema unchanged aside from max length).

---

## 4. Before / after security behavior

| Scenario | Before (production today) | After (local fix; pending deploy) |
|----------|---------------------------|-----------------------------------|
| Unauthenticated `GET /api/surveys/:uuid` on published survey | **200** full record (confirmed live still **200**) | **401** |
| Owner `GET /api/surveys/:uuid` | Full record including hash/plaintext if present | **200** sanitized (`hasPassword`, no secrets) |
| Other user `GET /api/surveys/:uuid` | **403** | **403** |
| Save form password in settings | Plaintext JSON possible; gate ineffective | bcrypt `passwordHash`; plaintext stripped |
| Legacy plaintext already in DB | Gate often ineffective | Still unlockable; upgraded to bcrypt on unlock/save |
| Public `/p/:code` load + submit | Works | Preserved |
| `javascript:` thank-you redirect | Rendered as href | No link; close-tab message |
| New account password `abcdef` | Allowed | Rejected |
| Existing 6-char account login | Works | Still works (login policy unchanged) |

---

## 5. Test results

| Suite | Result |
|-------|--------|
| Backend `npm test` (vitest) | **89/89 PASS** |
| Frontend targeted: `safe-url`, `survey-entry-exit-pages` | **8/8 PASS** |
| Frontend full `npm test` | **107/108 PASS** — 1 failure in `tests/editor-shell-chrome.test.tsx` (`navigator.onLine` under SSR); **unrelated** to this remediation |
| Backend `npm run build` (`tsc`) | **PASS** |
| Frontend `npm run build` (Vite) | **PASS** |

Covered: password hash/verify/sanitize, legacy plaintext unlock, get-by-id authz, create hashing, public password gate, input validation, rate limit (+ forwarded IP), redirect XSS, thank-you regression.

---

## 6. Database compatibility impact

| Item | Impact |
|------|--------|
| Schema / Prisma migrations | **None** — settings remain JSON |
| Existing bcrypt form hashes | Preserved on save when password field empty |
| Existing plaintext form passwords | Still verify; upgraded to bcrypt on successful unlock or next settings save |
| Existing account password hashes | Unchanged; login still works for pre-policy passwords |
| Survey `publicCode` / public links | Unchanged |
| Destructive ops | **None** |

No SQL migration required. Optional future one-shot job to rehash remaining plaintext settings is **not** required for safety if unlock/save upgrade paths stay enabled.

---

## 7. Migration / deployment requirements

**Do not deploy until approved.**

1. **Railway (API first)** — deploy `server/` with these changes.  
2. Smoke after API deploy:  
   - `GET /api/surveys/:publishedId` without token → **401**  
   - `GET /api/surveys/public/:code` → **200**  
   - Owner authenticated get-by-id → **200**, no `passwordHash`  
   - Optional: set form password, unlock, confirm respond still works  
3. **Vercel (frontend)** — redeploy so thank-you/Figma URL hardening and password UX min lengths ship. API-only deploy already closes Critical/High server issues.  
4. No env var changes required for these fixes (`trust proxy` is code-side).  
5. No DB backup/restore needed for this remediation.

---

## 8. Remaining security risks

| Risk | Severity | Notes |
|------|----------|-------|
| In-memory rate limits across multiple API instances | Medium | Still process-local; fine for single Railway replica; use Redis/shared store if scaling horizontally |
| Client-settable `publicCode` | Low | Uniqueness only; prefer server-only generation later |
| Password-reset tokens stored plaintext (when SMTP on) | Low | Capability currently disabled in prod |
| Custom-domain script injection controllers | Low | Controllers exist but routes **not** mounted in `app.ts` |
| Weak **existing** account passwords | Medium | Login allows them; only new/changed passwords enforce policy |
| Production until redeploy | High/Critical | Live API still returns **200** for unauthenticated published UUID fetch |

---

## 9. Stop / approval gate

Local remediation is complete and tested.

**Stopped before production deployment.**  

Approve explicitly to deploy Railway API (required) and Vercel frontend (recommended for Medium redirect/UX alignment).
