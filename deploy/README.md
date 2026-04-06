# Production deployment (Docker)

This repo is optimized for a **single production-style stack**: PostgreSQL + API + nginx web gateway.

## Quick start

1. Copy environment template and edit secrets:

   ```bash
   cp deploy/env/prod.env.example deploy/env/prod.env
   ```

2. Ensure `DATABASE_URL` credentials match `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB`.

3. From **repository root**:

   ```bash
   docker compose -f deploy/compose/docker-compose.prod.yml --env-file deploy/env/prod.env up --build
   ```

4. Open `http://localhost:8080` (web). API: `http://localhost:3000`.

5. After the first successful admin seed, set `RUN_SEED=false` in `deploy/env/prod.env` and recreate the API container.

## Optional publish ports

Set in `deploy/env/prod.env` if you need different host ports:

- `WEB_PUBLISH_PORT` (default `8080`)
- `API_PUBLISH_PORT` (default `3000`)
- `POSTGRES_PUBLISH_PORT` (default `5432`)

## Kubernetes scaffold

See [k8s/README.md](k8s/README.md) for `kustomize` layout (base + `overlays/prod`).

## Legacy `infra/` folder

Removed in favor of `deploy/`. Use only `deploy/compose/docker-compose.prod.yml`.
