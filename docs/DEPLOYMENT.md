# Deployment Guide

Phase 5A readiness notes: [`PHASE5A_REPORT.md`](./PHASE5A_REPORT.md).  
**Do not deploy until explicitly approved.**

## Recommended architecture

This stack is **not** a single Vercel project.

| Component | Host | Why |
|-----------|------|-----|
| React SPA (Vite) | **Vercel** | Static assets + SPA rewrites (`vercel.json`) |
| Express API | **Railway / Render / Fly.io / VPS / Docker** | Long-running Node, disk/object uploads, SMTP, rate limits |
| MySQL 8 | **Managed MySQL** (RDS, Cloud SQL, etc.) | External DB reachable only from the API host |
| Uploads | Persistent volume **or** S3/R2/GCS | Local disk is not durable across ephemeral instances |

Do **not** run Express `app.listen` as a Vercel serverless function. Local uploads and in-memory rate limits will break on ephemeral instances.

---

## Environment variables

### Frontend (Vercel build-time only)

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_API_URL` | Yes (prod) | Absolute API base ending in `/api`, e.g. `https://api.example.com/api` |

Never set `DATABASE_URL`, `JWT_SECRET`, or SMTP secrets on the frontend.

### Backend (API host secrets)

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | Yes | `mysql://USER:PASS@HOST:3306/DB` (+ SSL params per provider) |
| `JWT_SECRET` | Yes | ≥32 chars in production; placeholders rejected |
| `NODE_ENV` | Yes | `production` |
| `PORT` | No | Default `3001` |
| `FRONTEND_URL` | Yes (prod) | Exact Vercel origin |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated exact origins |
| `UPLOADS_DIR` | Recommended | Persistent path, e.g. `/data/uploads` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional | Enables mail / password-reset path |
| `PASSWORD_RESET_ENABLED` | Optional | Override capability (`true`/`false`) |

---

## MySQL provisioning

1. Create empty MySQL **8** database (or approved dump — not empty `backup.sql`).
2. Create app user with rights for Prisma migrate + runtime DML.
3. Enable TLS if the provider requires it; put SSL options in `DATABASE_URL`.
4. Restrict network access to the API host.
5. Size max connections for Prisma pool × API instance count (or use a pooler).

---

## Build and start commands

```bash
# Frontend (Vercel runs these via vercel.json)
npm ci
npm run build          # → dist/

# Backend
cd server
npm ci
npx prisma generate
npx prisma migrate deploy
npx tsc                # or your configured build
NODE_ENV=production node dist/index.js
```

Health checks after API boot:

- `GET /health` → `{ "status": "ok" }`
- `GET /api/system/capabilities`

---

## Database migration procedure

1. Take a provider snapshot/backup of the target DB.
2. Point API `DATABASE_URL` at the target (never a shared production DB during dry-runs).
3. From `server/`: `npx prisma migrate deploy`.
4. Confirm `_prisma_migrations` contains `20260326120000_mysql_init`.
5. Smoke register → login → survey CRUD → public submit.

Rollback: restore the DB snapshot; redeploy the previous API artifact.

---

## Deployment sequence (when approved)

1. Provision MySQL → migrate.  
2. Deploy API with secrets + persistent uploads → verify `/health` and CORS from the Vercel origin.  
3. Deploy frontend on Vercel with `VITE_API_URL`.  
4. End-to-end smoke: landing, auth, editor, publish, public submit, Answers.  
5. Only then point DNS / custom domain.

### Rollback plan

| Layer | Action |
|-------|--------|
| Frontend | Instant rollback to previous Vercel deployment |
| API | Redeploy previous image/commit |
| DB | Restore pre-migrate snapshot if schema change was applied |

---

## CORS and SPA routing

- `ALLOWED_ORIGINS` / `FRONTEND_URL` must match the browser origin exactly (scheme + host, no accidental trailing slash mismatch).
- Vercel SPA refresh is covered by `vercel.json` rewrite to `index.html`.
- API routes are **not** proxied by Vercel in production; the browser calls `VITE_API_URL` directly.

## File uploads

- Default: filesystem under `UPLOADS_DIR`.
- Single API instance + mounted volume is the minimum production path.
- Multi-instance: move avatars/recordings to object storage before horizontal scale-out.

## SMTP

- Configure SMTP to enable password-reset capability (or set `PASSWORD_RESET_ENABLED` intentionally).
- Leave SMTP empty only if mail features are not required.

## Security checklist

- [ ] Strong unique `JWT_SECRET` (≥32 chars)
- [ ] MySQL TLS / private networking
- [ ] Secrets only in host secret manager (not git, not Vercel frontend)
- [ ] CORS locked to production frontend origin(s)
- [ ] `/health` monitored
- [ ] Uploads not world-listable without auth where required

## Docker Compose (local full stack only)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000  
- API: http://localhost:3001  
- MySQL: localhost:3306 (compose defaults — **not** production)
