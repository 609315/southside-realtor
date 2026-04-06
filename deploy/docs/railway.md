# Railway / PaaS notes (optional)

If you later host outside Docker Compose:

1. Provision **PostgreSQL** and set `DATABASE_URL` on the API service.
2. Build the API from the **monorepo root** (workspace depends on `packages/shared-types`).
3. Required env: `DATABASE_URL`, `JWT_SECRET`, `META_WEBHOOK_SECRET`, `CORS_ORIGIN` (your public web URL).
4. Deploy the static web build from `apps/web_dashboard` (`npm run build`) behind CDN or static hosting; point the SPA at your API URL or use the same reverse-proxy pattern as `deploy/docker/nginx.conf`.
