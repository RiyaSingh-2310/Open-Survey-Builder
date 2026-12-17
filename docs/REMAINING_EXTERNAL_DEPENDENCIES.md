# Remaining External Dependencies — Open Survey Builder

**Date:** 2026-12-17  
Locally achievable product wiring is complete. The items below cannot be fully activated or verified without external accounts/credentials.

---

## 1. SMTP (email delivery)

**Needed for:** Password-reset emails, team invitation emails, survey response notification emails.

| Item | Detail |
|------|--------|
| Env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Optional | `PASSWORD_RESET_ENABLED=true` once SMTP works |
| Code status | Mailer + templates + `sendSurveyNotifications` wired on submit; reset request gated by capability |
| Without SMTP | APIs succeed safely; emails are skipped/logged; Forgot Password UI hidden when capability off |

---

## 2. Google OAuth

| Item | Detail |
|------|--------|
| Code status | Capability hard-disabled; no OAuth routes/identity tables |
| Needs | OAuth client ID/secret, redirect URLs, user-linking model, FE button enablement |
| Blocker | Product implementation + Google Cloud credentials |

---

## 3. Two-factor authentication

| Item | Detail |
|------|--------|
| Code status | Capability hard-disabled; no TOTP/WebAuthn implementation |
| Needs | Spec + storage + enrollment/challenge UX |

---

## 4. Payment questions

| Item | Detail |
|------|--------|
| Code status | Editor gated; public stub (confirm checkbox / external URL) |
| Needs | Stripe (or similar) keys, webhook verification, payout/refund policy |

---

## 5. reCAPTCHA

| Item | Detail |
|------|--------|
| Code status | Editor gated; local “I’m not a robot” stub only |
| Needs | Site key + secret + server verification |

---

## 6. Custom domains (DNS / TLS)

| Item | Detail |
|------|--------|
| Code status | API routes mounted; CRUD + resolve helpers exist |
| Needs | Real CNAME target, DNS verification automation, TLS termination at edge |
| Current snapshot | Placeholder `cname.survey-builder.local` |

---

## 7. Object storage (scale)

Not a hard feature blocker, but recommended before multi-instance API:

- Avatars / recordings / large file-upload answers currently use disk volume or inline JSON.

---

## What is NOT blocked

Core auth (email/password), survey builder, all non-provider question types, publish/respond, analytics/insights wiring, teams API, recordings API validation, revisions, closed forms, themes, retention job, CSV client export, admin approvals.
