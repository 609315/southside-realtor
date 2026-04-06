#!/bin/sh
set -e
until pg_isready -h "${POSTGRES_HOST:-postgres}" -U southside -d southside_crm; do
  echo "Waiting for postgres..."
  sleep 2
done
cd /app
npm run migrate -w @southside/api
if [ "$RUN_SEED" = "true" ]; then
  npm run seed -w @southside/api
fi
exec npm run start -w @southside/api
