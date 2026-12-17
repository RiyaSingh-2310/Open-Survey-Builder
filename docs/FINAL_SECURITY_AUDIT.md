# Final Security Audit — Open Survey Builder

**Date:** 2026-12-17  
**Scope:** Local codebase after Phase 2 + finalization wiring. No production secrets inspected or changed.

---

## Verified controls (PASS)

| Control | Evidence |
|---------|----------|
| Auth required on private survey/response routes | `auth` middleware; ownership/team checks in controllers |
| Unauthenticated survey UUID access | Prior remediation + `surveys.get-by-id.security` tests |
| Form password hashed (bcrypt); not returned to clients | `prepareSurveySettingsForStorage` + `sanitizeSurveyForClient` |
| Password-gate unlock token | JWT scoped access; password-gate tests |
| IDOR / foreign survey access | Ownership tests return 403 |
| Password policy (min length + complexity) | Auth validators |
| Rate limiting on auth / public write / invites / avatar | `createRateLimitMiddleware` in `app.ts` |
| CORS allowlist | Exact origin matching; 403 on deny |
| Security headers | `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options` |
| Upload MIME allowlists + size limits | `uploads.ts`; invalid type → 400 |
| Recording missing file → 400 (not 500) | Phase 2 + recordings tests |
| Capability gating for password-reset token minting when disabled | Still returns generic success (anti-enumeration) |
| Account export/delete respect capability flags | 403 when disabled |
| XSS hardening for redirects / media URLs | Prior safe-url remediation (code retained) |
| Prisma parameterized queries | No raw SQL string concatenation in app paths |

---

## Residual risks (accepted or ops-owned)

| Item | Severity | Status |
|------|----------|--------|
| In-memory rate limits (per process) | Medium | Documented; needs Redis/shared store for multi-instance |
| Client-settable `publicCode` uniqueness only | Low | Prefer server-only generation later |
| File-upload answers as inline base64 in JSON | Medium | Works; large files stress DB/API — object storage recommended at scale |
| Password reset without SMTP | Low | Capability off; no email leaked |
| Custom domain CNAME target is placeholder | Low | Provider snapshot local placeholder until real DNS config |
| Production MySQL via public proxy | Medium | Ops: prefer private networking (prior audit) |

---

## Critical / High findings this pass

**None open in local code** after Phase 2 + finalization. Prior Critical UUID leak and form-password plaintext issues remain fixed in source.

---

## Regression tests

- `server/tests/surveys.get-by-id.security.test.ts`
- `server/tests/password-gate.test.ts`
- `server/tests/security.headers.test.ts`
- `server/tests/code-injection-policy.test.ts`
- `server/tests/auth.*.test.ts` (password policy / account)

All included in **100/100** backend PASS run on 2026-12-17.

---

## Recommendations before production scale-out

1. Shared rate-limit store when running >1 API replica.  
2. Private MySQL networking; rotate any credentials that were ever exposed in chat/logs.  
3. Move large uploads/recordings to object storage.  
4. Enable SMTP only with verified From domain + monitoring.  
5. Re-run IDOR/password-gate probes on production after next deploy approval.
