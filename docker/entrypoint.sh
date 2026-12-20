#!/bin/sh
set -e

SCRIPT_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
APP_DIR="$(dirname -- "$SCRIPT_DIR")"

if [ -n "$DATABASE_URL" ]; then
  node "$APP_DIR/docker/migrate.mjs"
fi

exec node "$APP_DIR/.output/server/index.mjs"
