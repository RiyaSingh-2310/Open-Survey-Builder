#!/usr/bin/env bash
# Restore a MySQL dump into the target database.
#
# Usage:
#   ./scripts/restore-mysql.sh /path/to/dump.sql
#
# Required env (do not commit secrets):
#   MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
#
# This script refuses to run without explicit confirmation when the target
# database already contains tables.

set -euo pipefail

DUMP_FILE="${1:-}"
if [[ -z "${DUMP_FILE}" || ! -f "${DUMP_FILE}" ]]; then
  echo "Usage: $0 /path/to/dump.sql"
  echo "Provide MYSQL_HOST MYSQL_PORT MYSQL_USER MYSQL_PASSWORD MYSQL_DATABASE in the environment."
  exit 1
fi

: "${MYSQL_HOST:?MYSQL_HOST is required}"
: "${MYSQL_USER:?MYSQL_USER is required}"
: "${MYSQL_PASSWORD:?MYSQL_PASSWORD is required}"
: "${MYSQL_DATABASE:?MYSQL_DATABASE is required}"
MYSQL_PORT="${MYSQL_PORT:-3306}"

MYSQL_ARGS=(
  -h "${MYSQL_HOST}"
  -P "${MYSQL_PORT}"
  -u "${MYSQL_USER}"
  "-p${MYSQL_PASSWORD}"
  "${MYSQL_DATABASE}"
)

echo "Target: ${MYSQL_USER}@${MYSQL_HOST}:${MYSQL_PORT}/${MYSQL_DATABASE}"
echo "Dump:   ${DUMP_FILE}"

TABLE_COUNT="$(mysql "${MYSQL_ARGS[@]}" -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '${MYSQL_DATABASE}';" 2>/dev/null || echo "0")"

if [[ "${TABLE_COUNT}" != "0" ]]; then
  echo "WARNING: database already has ${TABLE_COUNT} table(s)."
  read -r -p "Type YES to overwrite/continue restore: " CONFIRM
  if [[ "${CONFIRM}" != "YES" ]]; then
    echo "Aborted."
    exit 1
  fi
fi

mysql "${MYSQL_ARGS[@]}" < "${DUMP_FILE}"
echo "Restore finished."

echo "Verification:"
mysql "${MYSQL_ARGS[@]}" -e "SHOW TABLES; SELECT COUNT(*) AS user_count FROM \\\`User\\\`;" || true
