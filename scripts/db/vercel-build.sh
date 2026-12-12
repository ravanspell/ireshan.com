#!/bin/sh
# Vercel build command (vercel.json).
#
# Production: apply migrations and reference data (`npm run db:deploy`), then build.
# Preview:    build only, so pull requests never touch the production database.
#
# Requires DIRECT_URL (Supabase session pooler, port 5432) in Vercel's
# Production environment. See "Database changes" in README.md.
set -eu

if [ "${VERCEL_ENV:-}" = "production" ]; then
  if [ -z "${DIRECT_URL:-}" ]; then
    echo "[build] DIRECT_URL is not set. Add the Supabase session pooler URL (port 5432) to Vercel's Production environment variables." >&2
    exit 1
  fi
  npm run db:deploy
else
  echo "[build] VERCEL_ENV is '${VERCEL_ENV:-}', not production: database left unchanged"
fi

npm run build
