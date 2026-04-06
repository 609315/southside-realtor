# Railway deployment notes

1. Create a **PostgreSQL** plugin and copy `DATABASE_URL` into the API service.
2. Add service from repo root with **root directory** `services/api` (or use Nixpacks with `npm install` at repo root + start command `npm run start -w @southside/api`).
3. Required env vars: `DATABASE_URL`, `JWT_SECRET`, `META_WEBHOOK_SECRET`, `CORS_ORIGIN` (web app URL), optional `S3_ENDPOINT`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`.
4. For Flutter/React, deploy static web from `apps/web_dashboard` build; mobile builds are local or CI (Codemagic, etc.).
