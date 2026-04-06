# Southside Realtors CRM

Production-first monorepo: **PostgreSQL + Node API + React admin (nginx)**. Runtime target is **Docker Compose** with one env file. A **Kubernetes** scaffold lives under `deploy/k8s/` for future use.

The **Flutter** app is a separate client; run it on a device/emulator and point it at the published API URL.

## Run production stack (Docker)

1. Copy and edit secrets:

   ```bash
   cp deploy/env/prod.env.example deploy/env/prod.env
   ```

   Keep `DATABASE_URL` in sync with `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`.

2. Start everything from the **repository root**:

   ```bash
   docker compose -f deploy/compose/docker-compose.prod.yml --env-file deploy/env/prod.env up --build
   ```

3. URLs (defaults):

   | Endpoint | URL |
   |----------|-----|
   | Admin UI (nginx + Vite build) | http://localhost:8080 |
   | API (direct; Flutter / webhooks) | http://localhost:3000 |
   | Postgres (host access) | `localhost:5432` |

4. First deploy: set `RUN_SEED=true` in `deploy/env/prod.env` once to create `admin@southside.local` / `ChangeMe!123`, then set `RUN_SEED=false` and recreate containers.

5. Verify:

   ```bash
   curl -s http://localhost:8080/health
   curl -s http://localhost:3000/health
   ```

More detail: [`deploy/README.md`](deploy/README.md).

## Repository layout

| Path | Purpose |
|------|---------|
| `deploy/compose` | Production `docker-compose.prod.yml` |
| `deploy/docker` | API + web Dockerfiles and nginx config |
| `deploy/scripts` | API entrypoint (wait DB, migrate, optional seed, start) |
| `deploy/env` | `prod.env` (gitignored) + `prod.env.example` |
| `deploy/k8s` | Kustomize base + `overlays/prod` |
| `services/api` | REST API source |
| `apps/web_dashboard` | React admin (built into web image) |
| `apps/mobile_flutter` | Field app (not containerized in prod stack) |
| `packages/shared-types` | Shared TS types for API workspace |
| `docs/` | PRD, API contracts, QA checklist |

## Kubernetes (optional)

```bash
kubectl apply -k deploy/k8s/overlays/prod
```

See [`deploy/k8s/README.md`](deploy/k8s/README.md). Replace image names and secrets before real use.

## Local Node (maintainers only)

Not required for production. To hack API without Docker: install Node 20+, `npm install` at repo root, Postgres running, `npm run migrate` / `npm run dev:api`. Prefer the Docker workflow above for a single source of truth.

## Flutter client

```bash
cd apps/mobile_flutter
flutter pub get
flutter run --dart-define=API_BASE=http://YOUR_HOST_IP:3000
```

Use your machine LAN IP or tunnel URL so the device can reach the API. See `apps/mobile_flutter/README.md`.
