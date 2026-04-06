# Southside Realtors CRM (MVP)

Monorepo for Phase 1: **Flutter** (field), **React** (admin), **Node.js** API, **PostgreSQL**.

## Layout

| Path | Purpose |
|------|---------|
| `apps/mobile_flutter` | Flutter mobile app |
| `apps/web_dashboard` | Vite + React admin dashboard |
| `services/api` | REST API |
| `packages/shared-types` | Shared TypeScript types |
| `infra` | Docker Compose (Postgres + API + nginx web for test/demo), Railway notes |
| `docs` | PRD, API contracts, QA checklist |

## Docker test/demo stack (Postgres + API + web)

From the **repository root**:

```bash
docker compose -f infra/docker-compose.yml --env-file infra/.env.compose.example up --build
```

Copy [`infra/.env.compose.example`](infra/.env.compose.example) to `infra/.env.compose` and pass `--env-file infra/.env.compose` when you want custom secrets (do not commit real secrets).

| URL | Purpose |
|-----|---------|
| [http://localhost:8080](http://localhost:8080) | Admin UI (nginx serves the Vite build; `/api` and `/health` proxy to the API) |
| [http://localhost:3000](http://localhost:3000) | API directly (use for Flutter, curl, Meta webhooks) |
| `localhost:5432` | Postgres (optional host access) |

Default login after seed: `admin@southside.local` / `ChangeMe!123`. Set `RUN_SEED=false` in your env file after the first successful boot if you want to skip seed on restarts.

Verify: `curl http://localhost:8080/health` and `curl http://localhost:3000/health`.

## Quick start (API + DB, local Node)

1. Install Node 20+.
2. `cd southside-realtor && npm install`
3. `cd infra && docker compose up -d` (or use Railway Postgres)
4. Copy `services/api/.env.example` to `services/api/.env` and set `DATABASE_URL`, `JWT_SECRET`, etc.
5. `npm run migrate`
6. `npm run dev:api` — API on `http://localhost:3000`

## Flutter

```bash
cd apps/mobile_flutter
flutter pub get
flutter run
```

(If the folder was scaffolded manually, run `flutter create .` once in that directory if files are missing.)

## Web dashboard

```bash
cd apps/web_dashboard
npm install
npm run dev
```

Or from repo root: `npm run dev:web` (after `npm install` at root).

## Default dev user

After first migration, seed creates `admin@southside.local` / `ChangeMe!123` (change in production).
