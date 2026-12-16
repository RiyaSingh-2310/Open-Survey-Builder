# MySQL Migration Notes

## What changed

| Area | Before | After |
|------|--------|-------|
| Prisma provider | `postgresql` | `mysql` |
| Driver adapter | `@prisma/adapter-pg` + `pg` | `@prisma/adapter-mariadb` + `mariadb` |
| JSON columns | PostgreSQL `JSONB` | MySQL `JSON` |
| Long strings | unbounded `TEXT` | `@db.Text` / `TEXT` (short fields stay `VARCHAR(191)`) |
| Docker DB | `postgres:15-alpine` | `mysql:8.0` |
| `DATABASE_URL` | `postgresql://...` | `mysql://USER:PASS@HOST:3306/DB` |

Application code uses the Prisma Client API only (no `$queryRaw`). Controllers, validators, JWT auth, and business logic were preserved.

## Migration history

PostgreSQL migration SQL is archived under:

`server/prisma/migrations_postgres_archive/`

A single MySQL baseline replaces them:

`server/prisma/migrations/20260326120000_mysql_init/`

That baseline SQL was regenerated with:

```bash
cd server
npx prisma migrate diff --from-empty --to-schema=prisma/schema.prisma --script
```

Prisma/MySQL leave `Json` columns without SQL `DEFAULT` values; Prisma Client applies schema `@default(...)` on write. Do not invent unsupported MySQL JSON defaults.

## Applying schema locally

```bash
cd server
cp ../.env.example .env   # or create server/.env
# set DATABASE_URL=mysql://survey:survey@localhost:3306/open_survey
npx prisma migrate deploy
# or for empty/dev DBs:
npx prisma db push
```

## Backup restore

`backup.sql` in the repo root is currently empty. When you provide a dump:

1. Inspect whether it is MySQL or PostgreSQL dialect.
2. If it is already MySQL, restore with `server/scripts/restore-mysql.sh`.
3. If it is PostgreSQL, convert identifiers/`JSONB`/boolean literals before restore, or import into a fresh schema via Prisma + seed instead of replaying the dump.
4. Confirm credentials with the operator before overwriting any existing database.

## Compatibility checks performed in code

- UUID primary keys remain Prisma `@default(uuid())` (client-generated; no `gen_random_uuid()` dependency).
- `Prisma.JsonNull` usage for optional JSON fields is retained (supported on MySQL).
- No Postgres `ILIKE`, arrays, or schema `"public"` usage in application code.
- Seed script and Prisma client both use the MariaDB adapter.
