FROM node:20-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-client \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
COPY packages/shared-types ./packages/shared-types
COPY services/api ./services/api

RUN npm install

RUN npm run build -w @southside/shared-types \
  && npm run build -w @southside/api

COPY deploy/scripts/wait-and-migrate.sh /wait-and-migrate.sh
COPY deploy/scripts/entrypoint-api.sh /entrypoint-api.sh
RUN chmod +x /wait-and-migrate.sh /entrypoint-api.sh

ENV NODE_ENV=production

EXPOSE 3000

ENTRYPOINT ["/entrypoint-api.sh"]
