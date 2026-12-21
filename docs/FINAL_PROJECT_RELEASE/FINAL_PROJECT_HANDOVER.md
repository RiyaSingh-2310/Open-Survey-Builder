# Project Handover

## 1. Run locally

```bash
# MySQL 8 running; copy server/.env.example → server/.env and fill DATABASE_URL, JWT_SECRET, FRONTEND_URL
cd server && npm install && npx prisma migrate deploy && npm run dev     # API on :3011
cd .. && npm install && npm run dev                                       # Vite on :8080
```

Respondent URL `/p/<publicCode>`; editor `/survey/<id>`. Local dev API restarts on file change (`tsx watch`); `touch server/src/index.ts` also clears the in-memory rate limiter.

## 2. Quality gates (run before every release)

```bash
npx vitest run && (cd server && npx vitest run)
npx tsc --noEmit -p tsconfig.app.json && (cd server && npx tsc --noEmit)
npx eslint .
npm run build && (cd server && npm run build)
```
Expected today: frontend 313 pass / 2 stale fail, server 195 pass, `tsc` 15 / 0, ESLint 64.

## 3. Tools added for operations

| Tool | Use |
|---|---|
| `server/scripts/legacy-compat-audit.ts` | read-only production-data compatibility audit (snapshot / SELECT-only user) |
| `docs/FINAL_PROJECT_RELEASE/evidence/production_readonly_queries.sql` | the 4 read-only queries |
| `docs/FINAL_PROJECT_RELEASE/evidence/server_validation_probe.py` | real-HTTP validation probe (`PROBE_BASE=…`; **local / staging only**) |
| `docs/FINAL_PROJECT_RELEASE/evidence/rate_limit_probe.py` | real-HTTP limiter probe (refuses hosted URLs) |
| `/api/health/ready` | DB-aware readiness |

## 4. Release procedure in one page

1. Owner approves `COMMIT_PLAN.md` → branch `release/phase-5` (no merge to `main`).
2. Owner approves staging (`FINAL_DEPLOYMENT_REPORT.md` §2) → deploy, run the QA suite in `monitor`, then `enforce`; verify the rate-limit bucket chain.
3. Owner runs the compatibility audit on a snapshot; confirm production env and a verified backup.
4. Production approval request (exact commits, env, backup, rollback) → deploy **API first** with `SERVER_ANSWER_VALIDATION=monitor` → verify → deploy frontend → observe monitor logs 24–48 h → `enforce` → smoke tests → logs → uploads → existing data.
5. Update `docs/PROJECT_PHASE_TRACKER.md` with timestamps, release identifier, counts and rollback info.

## 5. Where things are

Tracker `docs/PROJECT_PHASE_TRACKER.md` · phase docs `docs/FEATURE_*` · final package `docs/FINAL_PROJECT_RELEASE/` · rollout flag and rate-limit variables `server/.env.example`.

## 6. Contacts / secrets

No credentials are stored in the repository or documents. Production secrets live only in Railway / Vercel.
