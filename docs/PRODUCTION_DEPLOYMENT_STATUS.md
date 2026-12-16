# Production Deployment Status

**Date:** 2026-12-16  
**Frontend (existing):** https://open-survey-builder.vercel.app/ — **live (HTTP 200)**  
**Backend:** **not deployed**  
**MySQL production:** **not provisioned**

## Findings from inspection

| Item | Result |
|------|--------|
| Architecture | Vercel SPA + separate Express API + MySQL 8 ([DEPLOYMENT.md](./DEPLOYMENT.md)) |
| GitHub `main` | MySQL Prisma schema present (`provider = "mysql"`) |
| Backend entry | `server/src/index.ts` → `dist/index.js`; Node **20** (Dockerfile) |
| Build / start | `npm run build` (`tsc`) → `npm start`; Docker runs `prisma migrate deploy && npm start` |
| Uploads | Local disk via `UPLOADS_DIR` (avatars/recordings) — needs Railway volume |
| Live frontend API | Built with relative `/api` (no `VITE_API_URL`) — `/api/*` returns SPA HTML, **not** Express |
| Railway CLI | Available via `npx @railway/cli` — **Unauthorized** (login required) |
| Vercel CLI | Installed — **no credentials** (login required) |

## Blocked — actions only you can complete

### 1. Railway login + project (required for API + MySQL)

```bash
npx @railway/cli login
# then in server/:
npx @railway/cli init   # or link an existing project
```

Also ensure the Railway account has billing/plan capacity to add:

- One **Web Service** (root directory `server/`, Dockerfile)
- One **MySQL** plugin/service (MySQL 8)
- One **Volume** mounted at `/data/uploads` (or set `UPLOADS_DIR` to the mount path)

### 2. Confirm fresh DB schema init

Read and approve: [PRODUCTION_SCHEMA_INIT_PLAN.md](./PRODUCTION_SCHEMA_INIT_PLAN.md)

### 3. Vercel env + rebuild (after API URL exists)

In Vercel project settings (or after `vercel login`):

| Name | Value (example) |
|------|-----------------|
| `VITE_API_URL` | `https://YOUR-RAILWAY-API.up.railway.app/api` |

Then **redeploy** the frontend so the build embeds the API URL (Vite inlines env at build time). UI code does not need changes.

### 4. Backend env vars (Railway service — set after DB exists)

Names only:

- `DATABASE_URL`
- `JWT_SECRET`
- `NODE_ENV` (= `production`)
- `PORT` (Railway usually injects `PORT`)
- `FRONTEND_URL` (= `https://open-survey-builder.vercel.app`)
- `ALLOWED_ORIGINS` (= `https://open-survey-builder.vercel.app`)
- `UPLOADS_DIR` (= volume path, e.g. `/data/uploads`)
- Optional: `SMTP_*`, `PASSWORD_RESET_ENABLED`

## What was prepared locally (no secrets)

- [PRODUCTION_SCHEMA_INIT_PLAN.md](./PRODUCTION_SCHEMA_INIT_PLAN.md)
- `server/railway.toml` (Dockerfile + `/health` check)
- Existing `server/Dockerfile` already suitable for Railway

## Not claimed / not done

- Backend production URL  
- MySQL provisioned / migrated  
- Frontend `VITE_API_URL` set  
- Production E2E tests against a live API  
- SMTP / object storage beyond a single-instance volume plan  

## Next step after you unblock

Reply with:

1. Confirmation you completed **Railway login** (and preferably linked a project), and  
2. **Approved** for fresh empty MySQL + `prisma migrate deploy` only.

Then the remaining deploy, volume, env wiring, Vercel `VITE_API_URL`, and production smoke tests can be completed without redesigning the app.
