#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  node /app/docker/migrate.mjs
fi

exec node /app/.output/server/index.mjs
