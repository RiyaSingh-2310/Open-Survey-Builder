# Final Database Verification — Open Survey Builder

**Date:** 2026-12-17  
**Engine:** MySQL 8 via Prisma 7 (`@prisma/adapter-mariadb`)  
**Policy:** No production MySQL mutations or destructive operations this session.

---

## Schema

| Item | Status |
|------|--------|
| `server/prisma/schema.prisma` | Present (257 lines) |
| Init migration `20260326120000_mysql_init` | Present under `server/prisma/migrations/` |
| Lock file `provider = mysql` | Present |

### Models in use

`User`, `Team`, `TeamMember`, `Folder`, `Survey`, `SurveyResponse`, `QuestionRecording`, `ResponseDeletion`, `TeamInvitation`, `SurveyRevision`, `SurveyInsightEvent`, `CustomDomain`, `DomainRoute`, `PasswordResetToken`

Questions, settings, appearance, notifications, etc. are stored as JSON columns on `Survey` / responses — intentional flexibility.

---

## Verification methods this session

| Check | Result |
|-------|--------|
| Prisma schema validate (prior sessions / package aligned) | Used in migration phase |
| Backend CRUD unit/integration tests (mocked Prisma) | **100 PASS** |
| Live production CRUD via API | Verified in prior E2E audit (2026-12-17); **not re-executed** this finalization session |
| Local Docker MySQL | **BLOCKED** — Docker CLI unavailable on this machine |
| Direct SQL shell against Railway | **BLOCKED** — avoid exposing proxy credentials |

---

## Integrity expectations (enforced in app layer)

- Survey ownership / team role checks before mutate/list.  
- Responses tied to `surveyId`; session tokens scoped to response+survey.  
- Soft-delete / retention cleanup job moves/purges per retention settings.  
- Revisions snapshot JSON fields; restore preserves `isPublished`.  
- Insight events keyed by `surveyId` + `sessionId`.

---

## Migrations guidance (disposable DBs only)

```bash
cd server
npx prisma generate
npx prisma migrate deploy   # against disposable/staging DATABASE_URL only
```

**Do not** run migrate against production without backup + explicit approval.

---

## Verdict

Schema and application data paths are MySQL-native and consistent with production architecture. Live disposable MySQL smoke was **not** runnable here (no Docker). Production persistence remains evidenced by the prior E2E audit against Railway MySQL; treat a post-deploy smoke (register → survey → respond → list) as mandatory after the next approved release.
