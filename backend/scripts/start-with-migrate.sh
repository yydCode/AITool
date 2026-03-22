#!/usr/bin/env sh
set -eu

max_attempts="${DB_MIGRATION_MAX_ATTEMPTS:-30}"
sleep_seconds="${DB_MIGRATION_RETRY_SECONDS:-2}"
attempt=1

echo "Running database migrations before app startup..."

while true; do
  if alembic -c alembic.ini upgrade head; then
    break
  fi

  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "Database migrations failed after ${attempt} attempts." >&2
    exit 1
  fi

  echo "Migration attempt ${attempt} failed, retrying in ${sleep_seconds}s..." >&2
  attempt=$((attempt + 1))
  sleep "$sleep_seconds"
done

exec "$@"
