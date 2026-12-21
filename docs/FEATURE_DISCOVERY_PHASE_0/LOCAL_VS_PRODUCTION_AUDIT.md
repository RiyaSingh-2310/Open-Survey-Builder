# Local vs Production Audit

Date: 2026-12-21. Evidence tags: **[V]** verified by a command or browser observation in this phase · **[A]** assumption / not verifiable from here.

## 1. Project identity

| Check | Result | Evidence |
|-------|--------|----------|
| Project directory | `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` | [V] `pwd` |
| Process serving `localhost:8080` | Vite (`node_modules/.bin/vite`), PID cwd = project root, listening on `*:8080` | [V] `lsof -p … -d cwd` |
| Process serving `localhost:3011` | API (`tsx watch`), PID cwd = `…/Open-Survey-Builder/server` | [V] `lsof` |
| Is `localhost:8080` this same project? | **Yes** — served HTML contains `/src/main.tsx` from this repo and `/api` proxies to `127.0.0.1:3011` (`vite.config.ts`) | [V] `curl localhost:8080`, `vite.config.ts` |
| Local API health | `GET :3011/health` → `{"status":"ok"}`; `GET :8080/api/system/capabilities` → 200 | [V] |

## 2. Git state

| Item | Value | Evidence |
|------|-------|----------|
| Branch | `main` | [V] `git branch --show-current` |
| HEAD | `72b8fd07deb0252ad5219a92afb2417236bfce50` — "Add Key Oils complete survey specification." (2026-12-21 10:48 +05:30) | [V] |
| Remote | `origin` = `git@github.com:RiyaSingh-2310/Open-Survey-Builder.git` | [V] `git remote -v` |
| Remote HEAD | `72b8fd07…` — **identical to local HEAD** | [V] `git ls-remote origin HEAD` |
| Recent commits | `72b8fd0` Key Oils spec · `753f5a9` AND/OR logic fix · `e90f32e` progress bar component · `047edd7` serial numbers + bulk insert · `ef88759` settings layout · `22fe515` TOTP 2FA … (795 commits total) | [V] `git log` |
| **Uncommitted changes** | **9 modified source files (254 insertions / 11 deletions)** + untracked: 2 test files, `scripts/demo/`, 4 `docs/DEMO_*.md`, `docs/demo-screenshots/`, and this folder | [V] `git status`, `git diff --stat` |

Modified source files (made in the previous task, **not made in Phase 0**): `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionRenderer.tsx`, `hidden-fields.ts`, `question-visibility.ts`, `PublicSurvey.tsx`, `answer-values.ts`, `question-normalization.ts`, `types/survey.ts`. They add numeric logic operators, min/max length & value validation, email/phone/URL format checks, hiding of hidden/calculated blocks from respondents, hidden-field capture on submit, and jump-to-invalid-page on Submit.

**Consequence:** `localhost:8080` (Vite HMR) runs **HEAD + these uncommitted changes**. Production runs committed code only.

## 3. Do local and production run the same frontend build?

Method: export `HEAD` with `git archive`, build it in `/tmp` (`VITE_API_URL=/api vite build`), then compare file names (Vite content-hashes names) and SHA-256 of downloaded production assets.

| Asset | HEAD build | Production | Match |
|-------|-----------|-----------|-------|
| `index-C6m6JZm-.js` (entry) | built | referenced by `https://open-survey-builder.vercel.app/` | yes [V] |
| `vendor-react-Dg2K8TWS.js`, `vendor-query-Bx25YBgs.js`, `index-DItVVkPx.css` | built | referenced | yes [V] |
| `PublicSurvey-BhnBmKEc.js` | built | downloaded (HTTP 200) | **byte-identical** (SHA-256) [V] |
| `Editor-Bqcz5Iid.js` | built | downloaded (HTTP 200) | **byte-identical** (SHA-256) [V] |

**Conclusion [V]:** the production frontend is the build of commit `72b8fd0` (HEAD, also on GitHub `origin/main`). The repo's own `dist/` folder contains the same hashed asset names (`index-C6m6JZm-.js`, `Editor-Bqcz5Iid.js`, `PublicSurvey-BhnBmKEc.js`), i.e. it was also built from HEAD-equivalent code.

Local development differs from production by the uncommitted diff in §2. [V] (`git diff`)

## 4. Backend: what can and cannot be proven

| Check | Result |
|-------|--------|
| Production API health | `https://api-production-ea2740da.up.railway.app/health` and `/api/health` → `{"status":"ok"}` [V] |
| Same via Vercel rewrite | `https://open-survey-builder.vercel.app/api/system/capabilities` returns the **same JSON** as the Railway URL [V] — the Vercel → Railway proxy works |
| Behaviour parity (unauthenticated GETs) | 10 probes (`/api/health`, `/api/system/capabilities`, `/api/surveys`, `/api/surveys/public/doesnotexist`, `/api/auth/profile`, `/api/auth/admin/pending`, `/api/surveys/folders`, `/api/teams`, `/api/custom-domains/resolve`, an unknown route) returned **identical status codes and bodies** on production and on `localhost:8080` [V] |
| Deployed backend commit | **Not verifiable** — Railway dashboard/logs were not accessible and no version endpoint exists. Parity of responses is consistent with the same code but is **not proof** [A] |
| Production DB schema / migrations | Not accessed (no access, and Phase 0 forbids touching production data) [A] — the Docker `CMD` runs `prisma migrate deploy` on every start, so the schema should equal the two migrations in the repo [A] |

## 5. API configuration

| | Local | Production |
|---|---|---|
| Browser → API base | `getApiBaseUrl()` → `VITE_API_URL` or `/api` (none set in `.env`) → `http://localhost:8080/api` | always `/api` (`import.meta.env.PROD`) → `https://open-survey-builder.vercel.app/api` |
| Proxy | Vite proxy → `http://127.0.0.1:3011` | Vercel rewrite → `https://api-production-ea2740da.up.railway.app/api/:path*` |
| Database | local MySQL 8.0.46, database `open_survey`, host forced to `127.0.0.1` when starting the API (the `localhost` host triggers a Prisma pool error) | Railway-attached database [A] (not inspected) |
| Uploads | local `uploads/` folder via `UPLOADS_DIR` | `/data/uploads` Railway volume [A] |
| CORS | local origins + env list | `https://open-survey-builder.vercel.app` always allowed (`config.ts`) |

Local DB snapshot (read-only queries, counts only): 6 users (1 admin, 3 approved users, 1 pending, 1 rejected), 9 surveys, 13 responses, 54 revisions, 205 insight events; migrations `20260326120000_mysql_init` and `20260327120000_user_two_factor` both applied. [V]

## 6. Deployment configuration (files)

- `vercel.json`: framework vite, `npm run build`, output `dist`, three API rewrites + SPA fallback, immutable cache for `/assets/*`. `.vercel/project.json` links the folder to project `open-survey-builder`. [V]
- `server/railway.toml` + `server/Dockerfile` (migrate on start, uploads under `/data/uploads`). [V]
- Production environment variable values were not inspected. [A]

## 7. Differences that matter

| Area | Local (`:8080`) | Production | Impact |
|------|-----------------|------------|--------|
| Validation (min/max, email/phone/URL) | enforced | **not** enforced | demo forms behave differently |
| Numeric logic operators | available | **missing** | rules using them would not load/evaluate |
| Hidden/calculated blocks | hidden from respondents; hidden values saved | shown to respondents as "This question type cannot be answered in the current build." | visible defect in production |
| Submit with an error on an earlier page | jumps to that page | stays on last page with a vague toast | UX defect in production |
| Data | one throw-away local account and a demo survey | real data | – |

## 8. Production access in this phase

- The browser tab for production had **no stored session** (token absent) and `/dashboard` redirected to `/login` with "Authentication Required". [V]
- No credentials were supplied in the Phase 0 message, so authenticated production exploration was **not performed**. Everything stated about production is limited to the unauthenticated surface, public assets, and public API probes.

## 9. Verified facts vs assumptions

**Verified:** project path; ports 8080/3011 belong to this project; git state and remote parity; production frontend ≡ build of HEAD; Vercel→Railway proxy works; unauthenticated API behaviour identical; local DB schema/migrations; local code = HEAD + 9-file diff.

**Assumed / unknown:** Railway deployed commit and its environment; production DB contents/migrations; production environment variable names/values; whether Railway auto-deploys on push.
