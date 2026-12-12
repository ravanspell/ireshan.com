#!/bin/sh
# Applies every <dir>/*.sql in name order, as one transaction
# (`npm run db:reference`, `npm run db:fixtures`).
#
#   sh scripts/db/apply-sql.sh [--local-only] <dir>
#
# --local-only: refuse any database host but `db` or localhost (fixtures).
#
# Runs through `prisma db execute` (DIRECT_URL, else DATABASE_URL). A failure
# applies nothing; an advisory lock serialises concurrent runs. Files must not
# contain BEGIN/COMMIT/ROLLBACK. See "Database changes" in README.md.
set -eu

local_only=false
if [ "${1:-}" = "--local-only" ]; then
  local_only=true
  shift
fi
dir=${1:?Usage: sh scripts/db/apply-sql.sh [--local-only] <dir>}

if [ "$local_only" = true ]; then
  # Same URL as prisma.config.ts: environment first, then .env.
  host=$(node -e "
    require('dotenv').config({ quiet: true });
    const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
    try {
      process.stdout.write(url ? new URL(url).hostname : '');
    } catch {
      process.stdout.write('(unreadable URL)');
    }
  ")
  case "$host" in
    db | localhost | 127.0.0.1 | '[::1]') ;;
    *)
      echo "[db] Refusing to apply $dir to database host '${host:-(none set)}': only a local database (db, localhost) may get it." >&2
      exit 1
      ;;
  esac
fi

set -- "$dir"/*.sql
if [ ! -e "$1" ]; then
  echo "[db] No .sql files in $dir - nothing to apply"
  exit 0
fi

{
  echo 'BEGIN;'
  echo "SELECT pg_advisory_xact_lock(hashtext('db-apply-sql'));"
  for file in "$@"; do
    printf '\n-- %s\n' "$file"
    cat "$file"
    # Closes a last statement without ";". An extra ";" is harmless.
    printf '\n;\n'
  done
  echo 'COMMIT;'
} | npx prisma db execute --stdin

for file in "$@"; do
  echo "[db] Applied $file"
done
