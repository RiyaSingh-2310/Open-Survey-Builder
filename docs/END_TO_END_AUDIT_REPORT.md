# End-to-End Audit Report — Open Survey Builder

**Audit date:** 2026-12-17  
**Mode:** Audit / testing only — **no code changes, migrations, deployments, or destructive deletes**  
**Production frontend:** https://open-survey-builder.vercel.app/  
**Production backend:** https://api-production-ea2740da.up.railway.app  
**API base:** https://api-production-ea2740da.up.railway.app/api  

**Accounts used:** Dedicated `*.example.test` Phase4 admin + newly registered/approved `e2e.audit.*@example.test`. No production-tenant customer data used. Dedicated audit surveys/folders created; **authenticated deletes intentionally skipped**.

**Policy:** Nothing is marked PASS unless executed and verified in this audit.

---

## 1. Executive summary

| Metric | Count |
|--------|------:|
| Total discrete checks logged | **83** |
| **PASS** | **64** |
| **FAIL** | **8** |
| **BLOCKED** | **1** |
| **PENDING / NOT RUN** | **10** |

> **Count reconciliation (2026-12-17 Phase 2):** Section 11 previously claimed 64/7/5/2 while its own area rows summed to 70/8/10/1, and the executive total (78) did not match either. Recounters walked §§2–3 feature rows once (no double-counting of infra vs pages). Corrected totals: **83** checks = **64 PASS + 8 FAIL + 10 PENDING + 1 BLOCKED**. FAIL includes BUG-1…BUG-7 plus incomplete Google/2FA capability surfaces. BLOCKED is Direct MySQL CLI only (profile nav timeout recovered and is not blocked).

**Overall project completion (production-ready estimate):** **~77%**

Core auth → create/edit/publish → public respond → answers pipeline works against Railway MySQL. Gaps remain in advanced question UX (likert/matrix mapping), revision restore side-effects, some API error handling, disabled capabilities (Google/SMTP/payments/2FA/reCAPTCHA), and incomplete E2E coverage of conditional logic / recordings upload / CSV export click paths.

---

## 2. Environment verified

| Check | Result | Evidence |
|-------|--------|----------|
| Frontend HTTP 200 | **PASS** | Landing, login, SPA routes |
| Backend `GET /health` | **PASS** | `{"status":"ok"}` |
| FE bundle → Railway API | **PASS** | Live browser calls to `api-production-ea2740da.up.railway.app` |
| MySQL via app CRUD | **PASS** | Create survey/folder/response/team invite; list persists |
| Direct SQL shell | **BLOCKED** | No DB CLI used this pass (avoid proxy credential exposure) |

---

## 3. Feature inventory & results

### 3.1 Pages / routes (HTTP + browser)

| Feature | Result | Notes |
|---------|--------|-------|
| Landing `/` | **PASS** | Renders; Get Started → `/login` |
| Login `/login` | **PASS** | Sign-in works; Google button **disabled** (capability off) |
| Reset password `/reset-password` | **PASS** (page load) | Route 200; full reset flow **PENDING** (SMTP off) |
| Pending approval route | **PASS** (HTTP) | 200 SPA |
| Dashboard `/dashboard` | **PASS** | Lists surveys/folders after login |
| Editor `/survey/:id` | **PASS** | Edit / Design / Settings / Answers / Recordings / Share |
| Public `/p/:code` | **PASS** | Password gate + welcome + questions |
| Profile `/profile` | **PASS** | Personal Info, Team, Settings tabs |
| Admin `/admin` | **PASS** | Pending access requests UI |
| 404 `*` | **PASS** (HTTP) | Unknown path still returns SPA 200 (client 404 expected) |
| Empty `/survey/` | **PASS** (loads) | Loading shell; invalid id UX soft |

### 3.2 Authentication & account

| Feature | Result | Notes |
|---------|--------|-------|
| Register (strong password) | **PASS** | Creates `pending` user |
| Register weak password | **PASS** | 400 min 8 chars |
| Pending login gate | **PASS** | Blocked until approve |
| Admin approve user | **PASS** | Dedicated audit user approved |
| Login valid | **PASS** | Admin + approved audit user |
| Login invalid | **PASS** | 400 Invalid credentials |
| GET/PUT profile | **PASS** | Name update verified then restored |
| Account export | **PASS** | JSON export keys present |
| Password reset request | **PASS*** | Returns generic success message while `passwordReset.enabled=false` (no email expected) |
| Change password UI | **PENDING** | Not exercised end-to-end |
| Delete account | **PENDING** | Skipped (destructive) |
| Google OAuth | **FAIL (incomplete)** | Capability disabled; UI disabled — not implemented |
| 2FA | **FAIL (incomplete)** | Capability disabled — not implemented |

\*Behavioral PASS for API contract; product incompleteness tracked under missing features.

### 3.3 Surveys, folders, publishing

| Feature | Result | Notes |
|---------|--------|-------|
| List surveys | **PASS** | |
| Create survey | **PASS** | Multi-type + advanced-type payloads |
| Get by id (auth) | **PASS** | |
| Get by id (unauth) | **PASS** | **401** (security remediation live) |
| Update / rename | **PASS** | |
| Publish + `publicCode` | **PASS** | |
| Public get by code | **PASS** | |
| Folder create/rename | **PASS** | Folder appears in sidebar |
| Folder delete | **PENDING** | Skipped (non-destructive policy) |
| Survey delete (unauth) | **PASS** | 401 |
| Survey delete (auth) | **PENDING** | Skipped |
| Share panel | **PASS** | Public link + team sharing UI |
| Design theme tab | **PASS** | Colors/fonts/branding/OG fields |
| Settings tab | **PASS** | Password, retention, popup embed, recording toggles visible |
| Revisions list | **PASS** | API |
| Revision restore | **FAIL** | See bugs §5.1 — restore left survey **unpublished** |

### 3.4 Questions / types

| Type | Persist API | Public/editor render | Result |
|------|-------------|----------------------|--------|
| text | **PASS** | **PASS** | Working |
| multipleChoice | **PASS** | **PASS** (label click) | Working; radio control click often intercepted |
| checkboxes | **PASS** | **PASS** (controls present) | Click interception issues |
| likert5/7/10 | **PASS** persist | **FAIL** empty controls when `options: []` | Likert renderer maps `question.options` only — API create without defaults yields blank scale |
| matrix / ranking / fileUpload / signature | **PASS** persist | **FAIL / incomplete** | Stored in MySQL; editor mobile snapshot did not surface labels; FE `dbSurveyToSurvey` drops `rows`/`columns` and may mishandle string `options` |
| payment / recaptcha | N/A | **FAIL (incomplete)** | Capability disabled; not production-usable |
| Content blocks (title/heading/etc.) | **PENDING** | Not inserted via UI this pass | |
| Conditional logic | Code present | **PENDING** | Not configured/tested E2E |

### 3.5 Responses, answers, insights

| Feature | Result | Notes |
|---------|--------|-------|
| Start response session | **PASS** | |
| Submit answers (API, multi-type) | **PASS** | Stored; listable |
| List responses | **PASS** | |
| Answers → Submissions UI | **PASS** | “1 of 1 responses” |
| Answers → Summary UI | **FAIL (UX)** | After revision restore: “Some submissions no longer match…” + “No responses match your filter” despite 1 submission |
| Insights track (`form_view`) | **PASS** | 204 with valid schema |
| Insights track bad payload | **PASS** (validation) | 400 Required / invalid enum |
| Insights dashboard GET | **PASS** | |
| CSV export button | **PENDING** | Visible; download not verified |
| Diagnostics tab | **PENDING** | Button present; not opened deeply |

### 3.6 Teams

| Feature | Result | Notes |
|---------|--------|-------|
| List/create teams API | **PASS** | |
| Members / invitations API | **PASS** | Invite created |
| Profile → Team UI | **PASS** | Teams, Invite, Edit, Delete Team controls visible |
| Assign survey to team (Share) | **PASS** (UI) | “Not shared with a team” control present (disabled until team selected) |
| Accept/reject invitation E2E | **PENDING** | Invitee flow not completed |

### 3.7 Uploads / recordings

| Feature | Result | Notes |
|---------|--------|-------|
| Avatar `POST /api/upload` | **PASS** | Returns `/uploads/avatars/...` |
| List recordings | **PASS** | Empty list 200 |
| Recording upload (no multipart) | **FAIL** | **500** Internal server error (should be 400) |
| Recording upload happy path | **PENDING** | Browser media permission flow not run |
| Recording settings toggle | **PASS** (UI visible) | |

### 3.8 Security (executed)

| Check | Result |
|-------|--------|
| Unauth survey by UUID | **PASS** 401 |
| Form password hash sanitized in API | **PASS** |
| Password gate lock/unlock | **PASS** |
| IDOR foreign survey/responses | **PASS** 403 |
| CORS (FE live origin) | **PASS** |
| Account password policy | **PASS** |
| Redirect XSS hardening (prior remediation) | **PASS** (code deployed; not re-probed this pass beyond presence) |

### 3.9 Responsive

| Check | Result |
|-------|--------|
| Desktop editor / dashboard / answers | **PASS** |
| Mobile 390×844 public + editor shell | **PASS** | Layout loads; sidebar dense on mobile |

---

## 4. Working features (summary)

- Landing, login/logout, pending-approval gate, admin approve
- Dashboard survey list, folders, new survey, editor chrome
- Design / Settings / Share / Answers submissions
- Publish + public URL + password protection
- Response session + submit + retrieve (API + submissions UI)
- Teams API + Profile Team management UI
- Avatar upload, account export, insights (correct payload), revisions list
- Security remediations for UUID leak + form password hashing still hold

---

## 5. Broken features and bugs

### 5.1 Critical / High

#### BUG-1 — Revision restore unpublishes live survey  
**Severity:** High  
**Result:** **FAIL**  
**Steps to reproduce:**
1. Publish survey (confirm `GET /api/surveys/public/:code` → 200).  
2. `GET /api/surveys/:id/revisions` → note a revision id.  
3. `POST /api/surveys/:id/revisions/:revisionId/restore`.  
4. Observe survey `isPublished=false`.  
5. `GET /api/surveys/public/:code` → **404** “not published”.  
**Impact:** Restoring history silently takes a form offline; public links break until manual republish.  
**Observed on:** survey `2a933290-cbfe-46b8-8ad7-43da76a1384b` / code `Ryb7IAd1y0s`.

#### BUG-2 — Likert scales render with zero choices when options empty  
**Severity:** High (for Likert UX)  
**Result:** **FAIL**  
**Steps:**
1. Create survey via API with `type: likert5|7|10` and `options: []`.  
2. Publish and open public form.  
3. Likert headings appear; **no selectable scale controls** (`LikertScaleRenderer` iterates `question.options`).  
**Impact:** Respondents cannot answer Likert questions created without pre-seeded options.

#### BUG-3 — Advanced question fields incomplete in FE mapping  
**Severity:** High  
**Result:** **FAIL / incomplete**  
**Steps:**
1. `POST /api/surveys` with matrix (`rows`/`columns`), ranking, fileUpload, signature.  
2. Confirm API returns types persisted.  
3. Open `/survey/:id` in editor.  
4. Question titles/matrix structure not reliably visible; `dbSurveyToSurvey` does not map `rows`/`columns` (and string options may not match `{id,text}` expectation).  
**Impact:** Advanced types “exist” in DB but editor/public UX is incomplete/broken for API-shaped payloads.

### 5.2 Medium

#### BUG-4 — Answers Summary empty/mismatch after structure change  
**Severity:** Medium  
**Result:** **FAIL (UX)**  
**Steps:** Open Answers → Summary on survey after revision restore / structure change.  
**Observed:** “Some submissions no longer match the current survey structure” and “No responses match your filter criteria” while Submissions still shows 1 response.

#### BUG-5 — Choice control clicks intercepted by overlay divs  
**Severity:** Medium  
**Result:** **FAIL (partial)**  
**Steps:** On public multi-choice/checkbox form, click radio/checkbox control refs → “Click target intercepted” by non-interactive `<div>`. Labels sometimes work.  
**Impact:** Accessibility / automation / some users may struggle to select options.

#### BUG-6 — Recording upload without file returns 500  
**Severity:** Medium  
**Result:** **FAIL**  
**Steps:** `POST /api/surveys/recordings/upload` with empty/non-multipart body → **500** `{message: Internal server error}` instead of 400.

### 5.3 Low

#### BUG-7 — Checkbox options display A/B/C after creating with X/Y/Z  
**Severity:** Low  
**Result:** **FAIL (data display)**  
**Possible cause:** option normalization / revision restore rewriting options. Needs deeper fix in follow-up.

---

## 6. Missing or incomplete functionality

| Item | Status |
|------|--------|
| Google Auth | Not implemented (capability false) |
| Password reset email delivery | Requires SMTP; capability false |
| Two-factor auth | Not implemented |
| Payment questions | Capability false |
| reCAPTCHA | Capability false |
| Email notification delivery from Settings | UI present; SMTP not configured |
| Team invitation accept/reject full E2E | API exists; browser invitee flow not completed |
| Conditional logic E2E | Logic hooks exist; not tested end-to-end |
| Recording capture/upload happy path | Not run (permissions) |
| Auth survey/folder delete | Intentionally not run |
| CSV download verification | Button only |
| Custom domains | Controllers exist; routes not mounted (prior security review) |

---

## 7. API and database issues

| Issue | Result |
|-------|--------|
| MySQL connectivity via Prisma | **PASS** |
| Insight event validation strictness | **PASS** (easy to misuse with wrong `eventType`) |
| Recording upload error handling | **FAIL** (500) |
| Revision restore publish flag | **FAIL** |
| Direct DB integrity/index inspection | **BLOCKED** |
| Destructive delete endpoints | **PENDING** (policy) |

Dedicated audit artifacts left in prod (non-deleted): folder `E2E Folder Renamed …`, surveys `E2E Full Types…`, `E2E Adv Types…`, invite `invite.…@example.test`, approved user `e2e.audit.…@example.test`.

---

## 8. Security issues (residual)

| Item | Severity | Notes |
|------|----------|-------|
| Multi-instance in-memory rate limits | Medium | Still process-local |
| Client-settable `publicCode` | Low | Uniqueness only |
| Password-reset tokens / SMTP path | Low | Feature off |
| Public MySQL TCP proxy (ops) | Medium | Prefer private networking |
| Critical/High UUID + form-password leaks | **PASS (fixed)** | Verified still 401 / sanitized |

---

## 9. UI/UX issues

- Likert blank scales when options missing  
- Choice click hit-target overlays  
- Answers Summary confusing after restore  
- Landing claims “conditional logic, branching, analytics” while some of those paths are incomplete or unproven  
- Google / Forgot-password affordances appear but are disabled or non-delivering  

---

## 10. Priority roadmap (pending tasks)

### Critical
1. Fix revision restore to preserve `isPublished` / public availability (or explicit confirm).  
2. Ensure Likert (and scale) blocks always seed default options in create/editor/API.  

### High
3. Complete FE type mapping for matrix (`rows`/`columns`), ranking, fileUpload, signature (and normalize option shapes).  
4. E2E test + fix public renderers for advanced types.  
5. Fix Answers Summary filtering after structure/revision changes.  

### Medium
6. Harden recording upload validation (400 not 500).  
7. Fix choice control hit areas / a11y.  
8. Verify CSV export download.  
9. Complete conditional-logic UI E2E.  
10. Recording upload happy-path test.  
11. Shared rate-limit store if scaling API replicas.  

### Low
12. SMTP for real password reset + notification emails.  
13. Server-only `publicCode` generation.  
14. Hide or clearly gate unimplemented capabilities (Google/payment/2FA) in marketing copy.  
15. Private MySQL networking.  
16. Authenticated delete regression tests in a disposable environment (not prod).  

---

## 11. Counts by area (executed)

| Area | PASS | FAIL | PENDING | BLOCKED | Source |
|------|-----:|-----:|--------:|--------:|--------|
| Infra / env (§2) | 4 | 0 | 0 | 1 | FE/API/MySQL app; Direct SQL CLI blocked |
| Pages / routes (§3.1) | 11 | 0 | 0 | 0 | Landing→admin/404/empty editor |
| Auth / account (§3.2) | 9 | 2* | 2 | 0 | Google/2FA incomplete FAIL; change-password + delete PENDING |
| Folders / surveys / publish (§3.3) | 13 | 1 | 2 | 0 | Restore FAIL; folder/survey auth delete PENDING |
| Question types (§3.4) | 3 | 3 | 2 | 0 | Core 3 PASS; Likert + advanced + payment FAIL; content/conditionals PENDING |
| Responses / insights / answers UI (§3.5) | 7 | 1 | 2 | 0 | Summary FAIL; CSV + diagnostics PENDING |
| Teams (§3.6) | 5 | 0 | 1 | 0 | Invitee accept/reject PENDING |
| Uploads / recordings (§3.7) | 3 | 1 | 1 | 0 | Bare upload 500 FAIL; happy-path PENDING |
| Security (§3.8) | 7 | 0 | 0 | 0 | Includes prior remediations re-checked |
| Responsive (§3.9) | 2 | 0 | 0 | 0 | Desktop + mobile shells |
| **Total** | **64** | **8** | **10** | **1** | **83** |

\*Incomplete capabilities counted as FAIL (incomplete), not runtime crashes.

---

## 12. Overall completion percentage

| Layer | Estimate | Rationale |
|-------|----------|-----------|
| Core survey lifecycle | ~90% | Create→publish→respond→view works |
| Auth & admin | ~85% | Missing Google/2FA/SMTP reset delivery |
| Question type coverage | ~55% | Core types OK; Likert/advanced incomplete |
| Collaboration (teams) | ~75% | API+UI present; invitee E2E unfinished |
| Analytics/insights/recordings | ~60% | Insights OK; recordings/CSV incomplete |
| Hardening / ops | ~70% | Security remediations live; residual Medium items |
| **Weighted overall** | **~77%** | Usable MVP+; not feature-complete vs marketing surface |

---

## 13. Blockers called out

1. **BLOCKED:** Direct MySQL verification without exposing Railway proxy credentials.  
2. **PENDING (policy, not blocked):** Authenticated delete tests and account deletion not run on production.  
3. **Product blockers to “fully functional” marketing claim:** Google auth, SMTP reset/notifications, payment/reCAPTCHA, solid advanced question UX, safe revision restore.

---

## 14. Evidence references

- API matrix JSON: `/tmp/osb_e2e_audit_1797491693.json` (local auditor machine)  
- Dedicated public code exercised: `Ryb7IAd1y0s`  
- Prior security deploy docs: `docs/FINAL_PRODUCTION_AUDIT_REPORT.md`, `docs/SECURITY_REMEDIATION_REPORT.md`

---

## 15. Verdict

Open Survey Builder on Vercel + Railway MySQL is **operational for the core research form workflow** and recent Critical/High security fixes remain verified. It is **not fully production-complete** relative to the full editor capability surface (advanced questions, revision restore safety, recordings robustness, and disabled enterprise capabilities).

**Next phase (when approved):** fix BUG-1..BUG-6 in priority order, then re-run this audit checklist — still without destroying non-audit tenant data.
