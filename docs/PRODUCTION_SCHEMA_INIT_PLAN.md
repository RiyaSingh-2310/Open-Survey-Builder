# Production MySQL Schema Initialization Plan

**Status:** Awaiting your explicit confirmation before any production database writes.

## Context

- Application target: **MySQL 8** (Prisma `provider = "mysql"`).
- `backup.sql` is **0 bytes** — no PostgreSQL restore is possible or planned.
- No existing production MySQL data has been identified.
- Init migration: `server/prisma/migrations/20260326120000_mysql_init/`
- Postgres SQL lives only under `server/prisma/migrations_postgres_archive/` (archive; not applied).

## Proposed plan (fresh empty database)

1. Provision a **new empty** MySQL 8 database + app user on Railway (or equivalent).
2. Point the API service `DATABASE_URL` at that empty database (TLS if required by provider).
3. On first API deploy / boot, run **only**:
   ```bash
   npx prisma migrate deploy
   ```
   This applies `20260326120000_mysql_init` and creates application tables, indexes, and FKs.
4. **Do not** run `prisma migrate reset`, `db push --force-reset`, or seed scripts against production.
5. **Do not** restore `backup.sql`.
6. Verify `_prisma_migrations` contains the MySQL init migration, then smoke-test register/login.

## What will be created

Same schema validated in Phase 4 local testing, including (non-exhaustive):

- `User`, `Team`, `TeamMember`, `TeamInvitation`, `Folder`
- `Survey`, `SurveyRevision`, `SurveyResponse`, `SurveyInsightEvent`
- `QuestionRecording`, `ResponseDeletion`
- `CustomDomain`, `DomainRoute`, `PasswordResetToken`
- `_prisma_migrations`

## Risks / safeguards

| Risk | Mitigation |
|------|------------|
| Writing to a non-empty DB | Only use a newly created empty database; refuse unknown hosts |
| Destructive commands | Never `migrate reset` / force-push in production |
| Data loss from empty dump | N/A — starting fresh by design |
| Wrong dialect | Confirm `provider = "mysql"` before migrate |

## Confirmation required

Reply with explicit approval, for example:

> **Approved:** create a fresh empty MySQL 8 database and run `prisma migrate deploy` only.

Until that confirmation is received **and** Railway (or another host) credentials are available, no production DB writes will be executed.
