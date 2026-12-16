# Final Production Audit Report

**Date:** 2026-12-16 (updated after security remediation deploy)  
**Frontend:** https://open-survey-builder.vercel.app/  
**Backend:** https://api-production-ea2740da.up.railway.app  
**API base (frontend `VITE_API_URL`):** https://api-production-ea2740da.up.railway.app/api  

**Overall readiness:** Core survey lifecycle works in production. **Critical form-password hashing** and **High published-UUID leak** remediations are **deployed and independently verified**. Remaining risks are Medium/Low (in-memory rate limits across multi-instance, client `publicCode`, SMTP reset tokens, ops DB proxy exposure).

**Policy:** No production data was reset, truncated, or deleted. Dedicated audit/probe records only. No secrets, passwords, or JWTs are recorded here.

---

## Deployment identifiers (security remediation)

| Item | Value |
|------|--------|
| Git commit | `127d84100e014ab9d58b668ab36b32f1b1c8993d` (`fix: remediate form password hashing, survey UUID authz, and medium XSS/rate-limit gaps`) |
| Railway project | `open-survey-builder` (`8ea5a32f-05e9-4435-8eb8-edf37e01cbc1`) |
| Railway API deployment | `143aa6ee-ebbe-484d-9fb4-bb550745314e` |
| Railway API URL | https://api-production-ea2740da.up.railway.app |
| Vercel frontend URL | https://open-survey-builder.vercel.app/ |
| Vercel production JS bundle | `/assets/index-Q3vH144P.js` (replaced prior `index-B4v7Bgjx.js`) |
| `VITE_API_URL` in new bundle | **PASS** — still `https://api-production-ea2740da.up.railway.app/api` only |

Remediation detail: `docs/SECURITY_REMEDIATION_REPORT.md`.

---

## 1. Frontend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Vercel production | **PASS** | HTTP 200; `x-vercel-cache: HIT` |
| New security FE deploy | **PASS** | Bundle flipped to `index-Q3vH144P.js` after `127d841` push to `main` |
| Production API URL in bundle | **PASS** | Railway `/api` present; no localhost |
| Nested SPA routes | **PASS** | `/login`, `/dashboard`, `/survey/:id`, `/p/:code` |

---

## 2. Backend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Railway API online | **PASS** | `GET /health` → 200 `{"status":"ok"}` |
| Security deploy live | **PASS** | Unauthenticated `GET /api/surveys/:id` flipped from **200 → 401** after deployment `143aa6ee-…` |
| CORS | **PASS** | Vercel origin allowed (prior + continued FE↔API use) |
| DB migrate/reset on deploy | **PASS (none)** | No migrate/reset flags used; MySQL service remained Online |

---

## 3. Database connectivity

| Check | Result | Notes |
|-------|--------|-------|
| App ↔ Railway MySQL | **PASS** | Login, CRUD, respond, responses list |
| Direct SQL COUNT | **BLOCKED** | No interactive DB shell used this pass |
| Data preserved | **PASS** | Existing surveys/responses still listed; additive probe surveys only |

---

## 4. API integration status

| Check | Result | Evidence |
|-------|--------|----------|
| FE → Railway | **PASS** | Browser Network: `/api/auth/login`, surveys, responses on Railway host |
| Failed API (≥400) on dashboard load | **PASS** | No failed Railway resources observed post-login |

---

## 5. Authentication test results (post-deploy)

| Test | Result | Notes |
|------|--------|-------|
| Existing Phase4 admin login | **PASS** | Browser + API |
| Logout clears token | **PASS** | `sb_auth_token` / `sb_user` cleared; `/login` |
| Protected `/dashboard` when logged out | **PASS** (prior pattern; logout landed on login) |
| Profile / surveys with JWT | **PASS** | 200 |

---

## 6. Survey lifecycle (post-deploy)

Dedicated probes: **Security Remediation Probe…** (`publicCode=sMzB1VEcb5w`, password-gated) and new Untitled editor survey.

| Step | Result |
|------|--------|
| Create / edit in browser | **PASS** |
| Publish + public URL | **PASS** |
| Password gate unlock (browser) | **PASS** |
| Submit response (browser) | **PASS** — probe responses **2** |
| Retrieve responses (API + dashboard count) | **PASS** |
| Existing public `POpAofxBsMs` | **PASS** |

All question types / conditionals: still **NOT RUN** (unchanged scope).

---

## 7. Security verification (mandatory post-Railway)

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 1 | Unauthenticated `GET /api/surveys/:publishedId` | **PASS** | **401** `No token provided` |
| 2 | `GET /api/surveys/public/:code` | **PASS** | **200** |
| 3 | Authenticated owner get-by-id | **PASS** | **200** with questions |
| 4 | Responses never expose `password` / `passwordHash` | **PASS** | create/publish/owner/public locked+unlocked checked |
| 5 | Password-protected unlock | **PASS** | API unlock **200** + browser Unlock form |
| 6 | New form passwords hashed (bcrypt path) | **PASS** | create returns `hasPassword: true`, no plaintext; gate requires unlock; stored via `prepareSurveySettingsForStorage` (direct DB hash string **BLOCKED** without SQL) |
| 7 | Existing user login | **PASS** | |
| 8 | Public publish + submit | **PASS** | respond **201**; dashboard count updated |

---

## 8. Security findings (status after deploy)

| Severity | Finding | Status |
|----------|---------|--------|
| Critical | Form password hashing unused | **FIXED in production** |
| High | Published UUID full survey leak | **FIXED in production** (401 without auth) |
| Medium | Redirect / Figma `javascript:` href | **FIXED in FE bundle** (`getSafeHttpUrl`) |
| Medium | `trust proxy` unset | **FIXED** (`app.set('trust proxy', 1)`) |
| Medium | Weak new-password policy | **FIXED** (min 8 + letter + number for register/change/reset; existing logins OK) |
| Medium | In-memory rate limits multi-instance | **REMAINING** if scaling replicas |
| Low | Client-settable `publicCode` | **REMAINING** |
| Low | Reset tokens plaintext at rest | **REMAINING** (SMTP off) |
| Ops | Public MySQL TCP proxy surface | **REMAINING** |

---

## 9. Performance (spot)

| Check | Result |
|-------|--------|
| Health / public API | **PASS** (responsive post-deploy) |
| FE HTML | **PASS** |

---

## 10. Browser E2E (post FE+BE deploy)

| Check | Result |
|-------|--------|
| Login / logout | **PASS** |
| Create survey editor | **PASS** |
| Password unlock + submit | **PASS** |
| Response retrieval / counts | **PASS** |
| Desktop + mobile (390×844) public form | **PASS** |
| Failed Railway requests (observed) | **PASS** (none on dashboard sample) |

---

## 11. Pre-deploy test hygiene

| Check | Result |
|-------|--------|
| Backend unit tests | **89/89 PASS** |
| `editor-shell-chrome` / `navigator.onLine` | **PASS** after test-env mock (no app behavior change) |
| Backend + frontend builds | **PASS** |

---

## 12. Remaining blockers / follow-ups

1. Optional: shared-store rate limiting if running multiple API replicas.  
2. Optional: server-only `publicCode` generation.  
3. Optional: SMTP + hashed reset tokens.  
4. Optional: private networking for MySQL (avoid public TCP proxy).  
5. Broader question-type / conditional E2E still incomplete.

**No open Critical/High production blockers from the remediation set.**

---

## 13. Scorecard (executed)

| Area | Result |
|------|--------|
| Frontend deployment | **PASS** |
| Backend deployment | **PASS** |
| Database connectivity (via app) | **PASS** |
| Direct DB CLI | **BLOCKED** |
| API integration | **PASS** |
| Authentication | **PASS** |
| Survey lifecycle (core) | **PASS** |
| Security Critical/High remediations | **PASS** (verified live) |
| Security overall residual | **PASS with Medium/Low remainders** |
| Browser E2E | **PASS** |

**Verdict:** Production Open Survey Builder is **functionally connected** to Railway MySQL and the reviewed **Critical/High security remediations are live and verified**. Ready for real users with residual Medium/Low hardening items tracked above.
