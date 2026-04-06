#!/bin/sh
set -e
/wait-and-migrate.sh
if [ "$RUN_SEED" = "true" ]; then
  echo "RUN_SEED=true: running seed (skips if admin already exists)"
  cd /app && npm run seed -w @southside/api
fi
cd /app
exec npm run start -w @southside/api
