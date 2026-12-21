# Final Security Audit and Remediation (Phase 4 findings closed in Phase 5)

Scope: `server/` (Express 5 + Prisma + MySQL), `vercel.json`, repository hygiene. Nothing was tested against production. No secret values appear in this document.
Status vocabulary: **FIXED** (code in the working tree, tested locally, **not deployed**) · **MITIGATED** · **OPEN**.
Earlier numbering (F-01 … F-19) is from `docs/FEATURE_RELEASE_READINESS_PHASE_4/SERVER_VALIDATION_AND_SECURITY_AUDIT.md`; F-20 / F-21 are new in Phase 5.

## 1. Findings

| ID | Sev | Root cause | Fix | Test evidence | Remaining risk |
|---|---|---|---|---|---|
| F-01 server-side answer validation | H | server trusted the client | `answer-validation.ts`, `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` (Phase 4) | 37 + 7 tests; Phase 5 re-probe: 34 real-HTTP cases identical to Phase 4 "after"; monitor probe | production sequence (monitor → enforce) not yet run |
| F-02 / **F-20** token confusion | **H** | `auth` accepted any JWT with a `userId`. The 5-minute **2FA login challenge** (`{userId, purpose:'2fa-login'}`, issued after the *password* step) therefore worked as a full session → **2FA bypass** for accounts with 2FA enabled (2FA is on by default, `TWO_FACTOR_ENABLED`) | `auth` / `optionalAuth` reject tokens with `purpose` or `scope`; algorithm pinned to HS256 | `phase5-security.test.ts`: challenge token → 401, scoped token → 401, expired / wrong secret / `alg=none` → 401, normal token → 200 | token lifetime 24 h with no server-side revocation (accepted, see §3) |
| F-03 public payload leak | H | public survey GET returned owner / team / notification / automation / retention fields | fields removed (Phase 4) | unit + live local API | – |
| F-04 / F-09 limiter memory | M | map never evicted; per-process | sweep (≥ 5000 buckets, ≤ 1×/s) + hard ceiling 50 000 (oldest 10 % evicted) | `phase4-rate-limit-prune`, `phase5-security` (60 000-key flood stays ≤ 50 000) | per-process: correct for **one** replica only; resets on deploy; scale-out needs Redis |
| F-05 CORS header | M | `x-response-session-token` not allowed | added (Phase 4) | preflight test (204, header listed) | – |
| F-06 CSP / HSTS | L | none of them set | **API**: strict CSP (`default-src 'none'; frame-ancestors 'none'…`), HSTS (production only), `Permissions-Policy`, CORP. **Frontend** (`vercel.json`): HSTS, nosniff, referrer policy, permissions policy (camera/microphone kept for the recording feature), `X-Frame-Options: SAMEORIGIN` for everything except `/p/*` (respondent pages may be embedded), CSP in **Report-Only** | header tests + real `curl` of the API, production-mode run shows `Strict-Transport-Security` | frontend CSP is report-only until staging shows no violations (YouTube/Vimeo embeds, Google Fonts, user media); `vercel.json` headers are untested until a Vercel deploy |
| F-07 non-string ids → 500 | L | missing guard | 400 `INVALID_REQUEST` (Phase 4) | tests | – |
| **F-08** public rate limit | **H** | one shared 30 / 5 min bucket; ~12 requests per respondent; client IP behind Vercel unverified | endpoint-specific limits + identity buckets + `TRUST_PROXY_HOPS` + diagnostics (see `RATE_LIMIT_DECISION.md`) | 28 tests + real-HTTP probe | real client IP chain must be verified on staging; production limits unchanged until approval |
| F-10 `server/debug_token.js` | L | one-off debug script: signs a token with a placeholder-secret fallback and prints it | inspected: no import / script / Docker reference, history shows it was added in a feature commit; **deleted** | file gone, `git status` shows ` D` | recoverable from Git history |
| F-11 stray tracked files | L | empty `backup.sql`, outdated duplicate `.gitignore copia` | both inspected (0 bytes; `.gitignore copia` is a strict subset of `.gitignore`) and deleted; `/backup*.sql`, `/*.dump`, `/*.sql.gz`, `*.sqlite` now ignored | `git check-ignore` confirms; migrations still tracked | – |
| **F-12** CORS origins | M | production fallback origin always merged → a staging API would accept the production frontend | origins come **only** from `FRONTEND_URL` / `ALLOWED_ORIGINS` / `CORS_ORIGINS`; the legacy built-in origin is used **only when none is configured** (with a warning) so an existing deployment with incomplete env keeps working | config tests; real run with `NODE_ENV=production ALLOWED_ORIGINS=https://staging.example.com`: staging origin 200 + preflight 204 with credentials, production Vercel origin **403**, HSTS present; wildcard entries are dropped | **verify `ALLOWED_ORIGINS` is set explicitly on Railway production** (then the fallback is dead code) |
| F-13 stale config test | L | code and test disagreed | resolved by F-12 (code now matches the test's intent); the test was **not** edited | server suite 195 / 195 | – |
| F-14 uploads | L | SVG sanitiser is regex based | unchanged (inspected: auth + rate limit + MIME allow-list + 50 MB cap + `nosniff`; API CSP now also makes any directly opened SVG inert) | existing upload tests pass | consider a maintained sanitiser |
| F-15 / F-16 errors, config | – | – | inspected again: generic 500 body, CORS rejection = 403 `Origin not allowed`, monitor log contains only survey id, error code and counts, JWT secret rules unchanged | tests | – |
| **F-17** health | L | `/health` never touched the DB | `/health` stays a pure liveness probe; **new** `/health/ready` and `/api/health/ready` run `SELECT 1` and return 200 `{status:'ok',database:'ok'}` or 503 `{status:'degraded',database:'unavailable'}` (generic body, no driver text) | 3 tests incl. error-leak check; real call against the local MySQL → 200 | Railway health check path is configuration (not changed) – recommend `/health/ready` only if restarts on DB blips are acceptable |
| F-18 / F-19 | – | – | unchanged (no migration in this release; body limits and validator caps) | – | – |
| **F-21** unlimited public reads | L | `GET /public/:code` and `GET /respond/session/:id` had no limit | `public-read` bucket, 600 / 5 min / IP | probe | – |

## 2. Areas inspected with no change needed

* **Survey ownership / authorization:** every `/api/surveys/:id…`, responses, insights, recordings, revisions and team route sits behind `auth`; `surveys.ownership`, `surveys.get-by-id.security`, `team.roles` suites pass (195 / 195).
* **Response privacy:** the response list requires an owner / team member; a respondent can only read or finish its own session with the signed 2-hour session token (`scope: response-session`, checked server-side).
* **Public survey payload:** owner-private fields removed (F-03).
* **Input validation:** zod validators on insights; manual guards on `/respond`; answer validator caps size / shape.
* **Uploads:** see F-14.
* **Logging:** no tokens, passwords or answers are logged (`rg console.` over `server/src`).
* **Dependencies:** `npm audit` was **not** run (it contacts the registry; not requested) — recommended before release.

## 3. Accepted / documented risks

1. User session JWT lifetime 24 h, no refresh token and no server-side revocation: a stolen token works until expiry. Changing this is a product decision.
2. In-memory rate limiting (single replica only).
3. Frontend CSP is report-only; enforcement is a follow-up once staging reports are clean.
4. Production Railway environment variables cannot be inspected from the repository (see `FINAL_ENVIRONMENT_CONFIGURATION_GUIDE.md` checklist).

## 4. Unresolved critical / high

None known in the code. **F-08 and F-12 need a staging check of the real proxy chain and the production `ALLOWED_ORIGINS` value before deployment** (release gate, not a code defect).
