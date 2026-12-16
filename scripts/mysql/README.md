# MySQL restore materials

- Repo root `backup.sql` is currently **empty** (0 bytes).
- When a dump is provided, place it here or keep the path handy and run:

```bash
cd server
MYSQL_HOST=... MYSQL_PORT=3306 MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... \
  ./scripts/restore-mysql.sh /absolute/path/to/dump.sql
```

Do not invent credentials. Confirm with the database owner before restoring into a non-empty database (the script asks for `YES`).

If the dump is PostgreSQL dialect (`JSONB`, `"quoted"` identifiers, `CREATE SCHEMA public`), convert or rebuild via Prisma migrations + data export rather than replaying it verbatim on MySQL.
