# API Contracts — Phase 1

Base URL: `https://<host>/api/v1`  
Auth: `Authorization: Bearer <access_token>`

## Auth

| Method | Path | Body | Notes |
|--------|------|------|-------|
| POST | `/auth/register` | `{ email, password, fullName, role? }` | Admin-only in prod; dev may allow |
| POST | `/auth/login` | `{ email, password }` | Returns `{ accessToken, user }` |

## Users (Admin)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/users` | List users |
| PATCH | `/users/:id` | Update profile, `isActive`, role |

## Attendance

| Method | Path | Body | Notes |
|--------|------|------|-------|
| POST | `/attendance/clock` | `{ eventType, latitude, longitude, accuracyMeters? }` | Agent |
| GET | `/attendance/me` | query: `from`, `to` | Agent |
| GET | `/attendance/report` | query: `from`, `to`, `userId?` | Manager+ |

## Leads & customers

| Method | Path | Notes |
|--------|------|-------|
| GET | `/leads` | query: filters |
| GET | `/leads/:id` | |
| PATCH | `/leads/:id` | Customer update; audit |
| POST | `/leads/:id/reassign` | `{ userId }` | Manager+ |

**Webhook (public, secret):**  
`POST /api/v1/integrations/meta/leads` — header `X-Webhook-Secret: <META_WEBHOOK_SECRET>`  
Body: flexible JSON; normalized in code.

## Tasks

| Method | Path | Notes |
|--------|------|-------|
| GET | `/tasks` | query: `assigneeId`, `status` |
| POST | `/tasks` | `{ leadId, title, dueAt?, assigneeId? }` |
| PATCH | `/tasks/:id` | `{ status, title?, dueAt? }` |

## Dashboard (rollup)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/dashboard/performance` | query: `from`, `to` | Manager+ |

## Campaigns

| Method | Path | Notes |
|--------|------|-------|
| POST | `/campaigns` | `{ name, channel, filter, templateBody }` |
| POST | `/campaigns/:id/queue` | Build recipients from filter |
| POST | `/campaigns/:id/send` | Process queue (MVP inline worker) |

## Masked calling

| Method | Path | Notes |
|--------|------|-------|
| POST | `/masked/bindings` | `{ leadId, customerPhone }` | Returns binding stub |
| GET | `/masked/bindings` | List for agent |

## Projects & units

| Method | Path | Notes |
|--------|------|-------|
| GET | `/projects` | All authenticated |
| POST | `/projects` | Admin |
| PATCH | `/projects/:id` | Admin |
| GET | `/projects/:id/units` | |
| POST | `/projects/:id/units` | Admin |
| PATCH | `/units/:id` | Admin |

## Health

| GET | `/health` | No auth |

## Error shape

```json
{ "error": "message", "code": "OPTIONAL" }
```
