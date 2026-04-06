#!/bin/sh
# Wait for PostgreSQL, then run API migrations. Used by API entrypoint and Kubernetes Job.
set -e
POSTGRES_HOST="${POSTGRES_HOST:-postgres}"
until pg_isready -h "$POSTGRES_HOST" -U "${POSTGRES_USER:-southside}" -d "${POSTGRES_DB:-southside_crm}"; do
  echo "Waiting for postgres at $POSTGRES_HOST..."
  sleep 2
done
cd /app
npm run migrate -w @southside/api
