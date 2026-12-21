# F-08 — Public Rate Limit: Investigation, Decision and Rollout

**Status: TESTED LOCALLY. Production limit NOT changed (needs approval and a staging check of the real client address).**

## 1. What was wrong

`publicWriteRateLimit` was **one shared bucket** (`public-write`, 30 requests / 5 min) keyed by `req.ip`, applied to every public write endpoint
(`/surveys/respond`, `/surveys/:id/response-session`, `/surveys/public/:code/insights`, `/surveys/public/:code/access`, `/surveys/recordings/upload`).

## 2. Measured request cost of one respondent (real browser, local)

6-page respondent flow with Start → pages → Submit (Resource Timing in the page):

| Request | Count |
|---|---|
| `GET /api/surveys/public/:code` | 1 (2 with a refresh) |
| `POST /api/surveys/:id/response-session` | 1 |
| `POST /api/surveys/public/:code/insights` (view, start, page reached, submit) | **10** |
| `POST /api/surveys/respond` (final submit; + partial saves if enabled) | 1 |

≈ **12 write requests per respondent**; every refresh adds a `form_view` insight and a session read.
With a 30-request bucket, **two respondents per IP per five minutes** exhausted the limit → false `429` for classrooms, offices and mobile-carrier NAT.
This was reproduced in Phase 4 (the respondent saw "Too many requests" during QA).

## 3. Client address behind Vercel → Railway (reasoning; staging must confirm)

`vercel.json` rewrites `/api/*` to the Railway API. Chain: browser → Vercel edge → Railway edge → app.
Express was configured with `trust proxy = 1`, so `req.ip` is the **right-most** `X-Forwarded-For` entry = the address the *Railway edge* saw, which for rewritten traffic is
**Vercel's egress address, not the visitor**. If so, every visitor shares one bucket. This cannot be verified without a deployed chain (not available to the agent, production must not be probed with load).
Mitigations implemented:

* `TRUST_PROXY_HOPS` (default `1` = unchanged behaviour). Set to `2` only after staging shows the Vercel→Railway chain adds two trusted hops.
* `RATE_LIMIT_DIAGNOSTICS=true` adds an opaque `X-RateLimit-Bucket` fingerprint (8 hex chars of a SHA-256, no address) to responses, so on staging an operator can call `/api/health` from two networks and confirm **different** buckets — without log access and without exposing IPs.
* The raw `X-Forwarded-For` header is **never** read by the limiter any more (the old code fell back to its left-most, spoofable entry when `req.ip` was missing).
* The new limits are sized so that, even if the chain collapses everyone into one IP bucket, normal traffic is not blocked (see §4); identity buckets protect individual sessions regardless of the IP.

Spoofing (verified with unit tests and real HTTP): with `hops=1`, extra left-most entries do not change a client's bucket; with `hops=2` the second-from-right entry is used and prepended entries are ignored. The risk of `hops=2`: a client that reaches the Railway URL **directly** (bypassing Vercel) could pick its own bucket by forging the entry in front of its real address. That is why `2` must only be enabled after staging proves the chain and why per-identity buckets exist.

## 4. Decision — endpoint-specific limits (defaults, all overridable per environment)

| Bucket | Key | Window | Max | Why |
|---|---|---|---|---|
| `public-read` (public survey GET, session read) | IP | 5 min | 600 | cheap reads, stops enumeration of codes |
| `public-insights` | IP | 5 min | 1200 | ≈ 100 respondents × 12 events per IP |
| `public-insights-session` | `sessionId` only | 5 min | 120 | one client cannot flood events, independent of NAT |
| `public-response-session` | IP | 5 min | 120 | creates DB rows; ≈ 120 respondents starting per IP |
| `public-submit` | IP | 5 min | 240 | final / partial / terminated writes |
| `public-submit-response` | `responseId` only | 5 min | 30 | retry / partial-save storm for one response |
| `public-access` (password unlock) | IP + public code | 15 min | **10** | brute-force protection stays strict |
| `public-recording-upload` | IP | 5 min | 30 | unchanged |

Auth (10 / 15 min), avatar upload (10 / 5 min) and invitations (10 / 15 min) are unchanged.
Overrides: `PUBLIC_RATE_LIMIT_{READ,INSIGHTS,INSIGHTS_SESSION,SESSION,SUBMIT,SUBMIT_RESPONSE,ACCESS,UPLOAD}_MAX` (positive integers; invalid values are ignored).
Responses now carry `RateLimit-Limit / Remaining / Reset` and `Retry-After`; CORS exposes them to the browser.
Rate limiting was **not** disabled anywhere.

## 5. Evidence

* Unit / integration: `server/tests/phase5-security.test.ts` — 50 respondents × 11 requests behind one IP → 0 false 429; one session flood → 429 after 120 while another session on the same IP is unaffected; response-id retry cap; password unlock stays at 10 per form; spoofing and hop tests; limiter memory ceiling.
* Real HTTP against the local API: `evidence/rate_limit_probe.py` → `evidence/rate_limit_probe_output.json` (500 requests from 50 sessions: all passed; 125-event single-session flood: 120 passed, 5 blocked; unlock: 10 passed, 2 blocked; spoofed leading `X-Forwarded-For` values did not change the bucket).

## 6. Rollout (needs approval)

1. Deploy to staging with `RATE_LIMIT_DIAGNOSTICS=true`. From two different networks call `/api/health`; compare `X-RateLimit-Bucket`.
   * different values → keep `TRUST_PROXY_HOPS=1` (or the value that gives different buckets);
   * same value → set `TRUST_PROXY_HOPS=2`, redeploy, repeat; also confirm a direct call to the Railway URL cannot choose a bucket (accepted residual risk if it can, because identity buckets still apply).
2. Run the public flow with 20 simulated respondents from one IP on staging: expect 0 × 429.
3. Production: deploy with defaults; watch `429` rate in Railway logs for 48 h; tune with the env overrides (no redeploy of code).
4. Rollback: set the three `*_MAX` overrides high (e.g. 100000) or redeploy the previous image.

## 7. Remaining risk

* The in-memory store is per process: with more than one API replica limits multiply (see F-09). Railway runs one replica today; scale-out requires a shared store (Redis) — not built, documented.
* The real address chain is unverified until staging exists.
