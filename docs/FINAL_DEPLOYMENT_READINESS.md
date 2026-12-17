# Final Deployment Readiness — Open Survey Builder

**Date:** 2026-12-17  
**Status:** Ready for **approved** deploy of local finalization + Phase 2 fixes.  
**Do not deploy until explicitly approved.**

---

## Architecture (unchanged)

| Layer | Target |
|-------|--------|
| Frontend SPA (Vite) | Vercel |
| Express API | Railway |
| Database | Managed MySQL 8 |
| Uploads | Railway volume (`UPLOADS_DIR`) |

---

## Build verification (this session)

| Build | Command | Result |
|-------|---------|--------|
| Frontend | `npm run build` | **PASS** → `dist/` |
| Backend | `cd server && npm run build` | **PASS** (`tsc` → `dist/`) |
| FE tests | `npm test` | **123/123 PASS** |
| BE tests | `cd server && npm test` | **100/100 PASS** |

---

## Environment checklist

### Vercel (frontend)

- [ ] `VITE_API_URL=https://<railway-api-host>/api`
- [ ] Production domain listed in API `ALLOWED_ORIGINS` / `FRONTEND_URL`

### Railway (API)

- [ ] `DATABASE_URL` MySQL (private networking preferred)
- [ ] `JWT_SECRET` ≥32 chars, unique
- [ ] `NODE_ENV=production`
- [ ] `FRONTEND_URL` exact Vercel origin
- [ ] `ALLOWED_ORIGINS` includes Vercel origin(s)
- [ ] `UPLOADS_DIR` on persistent volume
- [ ] Optional: SMTP_* + `PASSWORD_RESET_ENABLED` when mail required
- [ ] Optional capability overrides: `ACCOUNT_EXPORT_ENABLED`, `ACCOUNT_DELETION_ENABLED`

### Not required for core MVP

Google OAuth, Stripe, reCAPTCHA keys (capabilities remain disabled until implemented/configured).

---

## Deploy sequence (when approved)

1. Confirm MySQL backup/snapshot.  
2. Deploy **Railway API** from the approved commit (includes Phase 2 + finalization).  
3. Smoke: `GET /health`, `GET /api/system/capabilities`.  
4. Deploy **Vercel** frontend with matching `VITE_API_URL`.  
5. E2E smoke: login → create/publish survey → public submit → Answers/Insights → optional recording.  
6. Verify CORS from the live Vercel origin.

**No schema migration is required** for this finalization set (no Prisma migration added).

---

## Rollback

| Layer | Action |
|-------|--------|
| Vercel | Instant rollback to previous deployment |
| Railway | Redeploy previous image/commit |
| DB | N/A for this release (no migrate); restore snapshot only if a future migrate is applied |

---

## Post-deploy probes (required)

1. Unauth `GET /api/surveys/:uuid` → 401  
2. Publish → public code 200; closed form / password gate as configured  
3. Submit response → appears in Answers + insights increment  
4. Revision restore does **not** unpublish  
5. Recording upload without file → 400  

---

## Blockers to “fully featured” SaaS claim

See `REMAINING_EXTERNAL_DEPENDENCIES.md` (SMTP, Google, payments, reCAPTCHA, real custom-domain DNS).
