#!/bin/sh
# Static checks on database files; needs no database (`npm run db:lint`, Database workflow).
#
# Reference data and fixtures: named NN_name.sql, no BEGIN/COMMIT/ROLLBACK.
# Migrations: every folder has a migration.sql.
#
# See "Database changes" in README.md.
set -u

status=0
fail() {
  echo "[db:lint] $*" >&2
  status=1
}

# Reference data and fixtures. apply-sql.sh wraps each folder in one
# transaction. PL/pgSQL's BEGIN and END; are allowed.
for file in prisma/reference/*.sql prisma/fixtures/*/*.sql; do
  [ -e "$file" ] || continue

  if ! basename "$file" | grep -Eq '^[0-9]{2,}_[a-z0-9_]+\.sql$'; then
    fail "$file: name it NN_name.sql, e.g. 30_plans.sql"
  fi

  if grep -Eiq '^[[:space:]]*((BEGIN|COMMIT|ROLLBACK)([[:space:]]+(TRANSACTION|WORK))?[[:space:]]*;|START[[:space:]]+TRANSACTION)' "$file"; then
    fail "$file: remove BEGIN/COMMIT/ROLLBACK - apply-sql.sh wraps the folder in one transaction"
  fi
done

# Migrations: every folder holds its migration.sql.
for dir in prisma/migrations/*/; do
  [ -f "${dir}migration.sql" ] || fail "${dir}: missing migration.sql"
done

if [ "$status" -eq 0 ]; then
  echo "[db:lint] OK"
fi
exit "$status"
