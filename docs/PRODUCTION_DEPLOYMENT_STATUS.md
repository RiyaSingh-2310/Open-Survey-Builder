# Production Deployment Status

**Updated:** 2026-12-16  
**Frontend (existing):** https://open-survey-builder.vercel.app/  
**Backend (Railway):** https://api-production-ea2740da.up.railway.app  

---

## 1. Original database discovery results

| Source | Result |
|--------|--------|
| PostgreSQL local (`psql`, Homebrew, port 5432) | **Not installed / not running** |
| Docker Postgres/MySQL | **Docker CLI unavailable** |
| Repo `backup.sql` | **0 bytes — invalid / empty** |
| Other SQL dumps under this project | **None with Open Survey Builder data** |
| Hosted Postgres credentials in env | **None found** |
| `server/.env` | Points only at local Phase 4 MySQL (`open_survey_test` on `127.0.0.1:3308`) |
| Local Phase 4 MySQL (still running) | **Only recoverable application data** |

### Recoverable data characterization (Phase 4 local MySQL)

| Table | Count |
|-------|------:|
| User | 3 |
| Survey | 2 (+ later prod smoke creates more on Railway) |
| SurveyResponse | 2–3 |
| Team | 1 |
| TeamMember | 1 |

Users are Phase 4 E2E accounts (`*.example.test`), not an upstream production tenant dump. **No original PostgreSQL production dataset was accessible anywhere on this machine or in repo backups.**

PostgreSQL→MySQL record migration from a live Postgres source: **N/A (source unreachable).**  
MySQL→Railway MySQL restore of the verified Phase 4 dump: **done.**

---

## 2. Backup verification

| Item | Status |
|------|--------|
| Full `mysqldump` of `open_survey_test` | **PASS** — ~25 KB, non-empty |
| Readable (`CREATE TABLE` / `INSERT`) | **PASS** |
| Stored outside Git | Agent store `db-backups/` (gitignored path) |
| Source DB modified | **No** — dump only |

---

## 3. Source → destination record counts (at restore)

| Entity | Source (local Phase 4) | Destination (Railway MySQL `railway`) |
|--------|------------------------:|--------------------------------------:|
| User | 3 | 3 |
| Survey | 2 | 2 |
| SurveyResponse | 3 | 3 |
| Team | 1 | 1 |
| TeamMember | 1 | 1 |
| `_prisma_migrations` | `20260326120000_mysql_init` | same |

After production smoke, Railway also has **Prod Smoke Survey** (+1 survey, +1 response). Local source was **not** deleted or reset.

---

## 4. PostgreSQL → MySQL migration results

- **Not executed** — no accessible PostgreSQL with application data.
- Schema already MySQL via `20260326120000_mysql_init`.
- Data path used: **verified MySQL dump → Railway MySQL** (preserves IDs, hashes, FKs).

---

## 5. Railway infrastructure

| Resource | Status |
|----------|--------|
| Project | `open-survey-builder` |
| API service | **Online** — https://api-production-ea2740da.up.railway.app |
| Database | Railway **MySQL** service (template image `mysql:9`; app uses MySQL protocol via Prisma MariaDB adapter) |
| DB connectivity | **PASS** — migrate deploy “No pending migrations”; API CRUD works |
| Volume `api-volume` | Mounted at `/data/uploads` — **Ready** |
| MySQL volume | `/var/lib/mysql` — **Ready** |
| GitHub auto-deploy | Temporarily **disconnected** after competing builds; prefer `railway up` from `server/` or re-link with root `server/` once stable |

### Backend env vars configured (names only)

`DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`  
(+ Railway-injected `RAILWAY_*`)

---

## 6. Persistent storage

- `UPLOADS_DIR=/data/uploads` on Railway volume.
- Avatar upload smoke: `POST /api/upload` → **200** with `/uploads/avatars/...` URL.
- Dockerfile adjusted so volume dirs are created at start (writable).

---

## 7. Vercel API integration status

| Item | Status |
|------|--------|
| Live frontend | https://open-survey-builder.vercel.app/ (**200**) |
| Built `VITE_API_URL` | **Not set** — SPA still calls same-origin `/api` (returns HTML) |
| Backend CORS | **PASS** — allows `https://open-survey-builder.vercel.app` |
| Vercel CLI | **Not authenticated** (login required) |
| Browser Vercel session | Login wall — cannot set env without your login |

### Required manual action (blocker for full frontend↔API wiring)

1. Log in to Vercel (CLI or dashboard).  
2. Project → Settings → Environment Variables → Production:  
   - `VITE_API_URL` = `https://api-production-ea2740da.up.railway.app/api`  
3. **Redeploy** the frontend (Vite inlines env at build time).  
4. Confirm Network tab calls go to `api-production-ea2740da.up.railway.app`.

---

## 8. Production API test results (against Railway)

| Test | Result |
|------|--------|
| `GET /health` | **PASS** |
| MySQL connectivity / migrate | **PASS** |
| Existing user login (Phase 4 admin) | **PASS** |
| Profile retrieval | **PASS** |
| Survey listing (preserved + smoke) | **PASS** |
| Existing survey + public code `oI57qn7S1hg` | **PASS** |
| Existing responses retrieval | **PASS** (2) |
| Survey create / publish / public submit | **PASS** |
| CORS preflight from Vercel origin | **PASS** |
| File upload (`/api/upload`) | **PASS** |
| Data after service restart | **PASS** (surveys still present) |
| Frontend end-to-end in browser against API | **BLOCKED** until `VITE_API_URL` redeploy |

---

## 9. Remaining blockers

1. **Vercel authentication** — set `VITE_API_URL` and redeploy frontend (required for the live site to talk to Railway).  
2. Optional: re-enable GitHub→Railway auto-deploy with root directory `server/` and no competing bad healthchecks.  
3. Optional SMTP for password-reset capability.  
4. No recoverable **pre-Phase-4 / upstream Postgres** dataset was found; if you have a hosted Postgres URL or non-empty dump, provide it for a second-pass import.

---

## 10. Honest summary

| Goal | Status |
|------|--------|
| Preserve all recoverable existing data | **Done** (Phase 4 MySQL → Railway; source untouched) |
| Production MySQL + API | **Done** and verified |
| Persistent uploads volume | **Done** and upload-tested |
| Frontend fully wired | **Pending your Vercel login + env + redeploy** |

Backend URL to use for `VITE_API_URL`:

```text
https://api-production-ea2740da.up.railway.app/api
```
