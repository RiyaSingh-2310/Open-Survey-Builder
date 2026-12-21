# Rollback and Recovery Guide

The release contains **no database migration**, therefore no rollback ever needs a migration "down" step.

## 1. Rollback layers (fastest first)

| Situation | Action | Time | Data impact |
|---|---|---|---|
| Validation rejects legitimate respondents | set `SERVER_ANSWER_VALIDATION=monitor` and restart the API (never leave `off` as a permanent workaround) | seconds | none |
| Public rate limit too tight | raise `PUBLIC_RATE_LIMIT_*_MAX` (e.g. `100000`) and restart | seconds | none |
| Wrong client-IP bucket | set `TRUST_PROXY_HOPS` back to `1` and restart | seconds | none |
| Frontend defect | Vercel → Deployments → previous production deployment → **Promote** | instant | none |
| API defect | Railway → previous deployment → **Redeploy** (old image). Do this **after** promoting the old frontend, otherwise the new frontend's terminated submissions hit an old API | 1–2 min | none: responses written by the new API stay readable (same JSON shape; `terminated` is a free-text status) |
| Data corruption (not expected) | restore the pre-release database backup into a **scratch** database first, compare, then decide; restoring in place loses responses collected after the backup — needs explicit approval | – | possible loss |

CORS lock-out (a wrong `ALLOWED_ORIGINS` blocks the frontend): fix the variable and restart; until then the legacy fallback does **not** apply because an explicit list exists.

## 2. Backup and restore procedure (verified locally, NOT yet on production)

Verified on 2026-12-21 against the local database (`evidence` summarised in `FINAL_TEST_REPORT.md` §3): dump 587 KB, restore into a scratch database, row counts and an id checksum identical, scratch database dropped.

```bash
# 1. dump (consistent snapshot, no table locks); credentials via environment, never on the command line
MYSQL_PWD="$DB_PASSWORD" mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
  --single-transaction --routines --triggers --no-tablespaces "$DB_NAME" > backup-$(date +%Y%m%d-%H%M).sql

# 2. verify by restoring into a NEW scratch database (never into the live one)
mysql -u <admin> -e "CREATE DATABASE restore_check"
mysql -u <admin> restore_check < backup-YYYYMMDD-HHMM.sql

# 3. compare counts / checksum with the source
SELECT COUNT(*) FROM Survey;  SELECT COUNT(*) FROM SurveyResponse;
SELECT MD5(GROUP_CONCAT(id ORDER BY id)) FROM SurveyResponse;

# 4. drop the scratch database; store the dump encrypted and OUTSIDE the repository (backup*.sql is git-ignored)
```

Production: use Railway's database backup / volume snapshot feature **and** a manual dump taken before step 3 of the deployment order. A backup is "verified" only after step 2 succeeded once. Status today: **procedure verified, production backup NOT confirmed.**

## 3. Failed-step protocol during a production deployment

Stop immediately → save the Railway / Vercel logs and the failing request ids → do not continue blindly → decide the rollback layer from the table above → any destructive step (restoring a database, deleting data) requires explicit approval.

## 4. After a rollback

Update `docs/PROJECT_PHASE_TRACKER.md` (production status), keep the evidence, open a defect with the logs, and re-run the staging suite before the next attempt.
