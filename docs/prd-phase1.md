# Southside Realtors CRM — Phase 1 PRD (MVP, frozen)

**Version:** 1.0 (frozen for 8–10 week MVP)  
**Stack:** Flutter mobile, React admin web, Node.js API, PostgreSQL, Railway; S3-compatible object storage for media/imports; Meta/Twilio-style integrations behind adapters.

## Out of scope (Phase 1)

- AI chatbot for project Q&A
- Speech-to-text, sentiment analysis, automated lead insights by location/price
- Client self-service site visit booking
- Full omnichannel chat history UI (schema may reserve `interaction_logs` for Phase 2)

## Roles

| Role    | Capabilities (summary) |
|--------|-------------------------|
| Admin  | All; customer CRUD; broadcasts; attendance reports; project/unit pricing; user management |
| Manager| Team oversight; lead reassignment; reports; campaigns (if granted) |
| Agent  | Own leads/tasks; clock in/out; masked calling hooks; view assigned projects/pricing |

## Feature acceptance criteria

### A. Attendance (GPS)

1. Agent can **clock in** once per calendar day (configurable grace: duplicate same-day blocked unless admin overrides).
2. Each clock-in/out stores: `user_id`, `occurred_at`, `latitude`, `longitude`, `accuracy_meters` (nullable), `source` (`mobile`), `event_type` (`clock_in` | `clock_out`).
3. **Work hours** for a day = sum of segments between paired in→out; if orphan clock-in, segment open until end-of-day rule (documented: 0h until paired or admin correction).
4. Admin/Manager can list attendance by date range and user; exportable shape defined in API contracts.
5. Location sync: client sends best-effort GPS; server stores as-is (no third-party map validation in MVP).

### B. Meta lead integration

1. **Webhook** endpoint accepts POST from Meta (or test harness); validates shared secret header/query.
2. Payload is normalized to internal `Lead` fields; **idempotency** via `external_id` + source `meta`.
3. New lead triggers **default task** (“Initial follow-up”) and eligible for **auto-assignment** (see D).
4. Failed parses are logged to `lead_events` with `type=ingestion_error` for operator review.

### C. Lead auto-assignment & tasks

1. **Auto-assign** round-robin among active agents in a configurable pool (MVP: all agents with role `agent` and `is_active`).
2. **Tasks**: create, list (filtered by assignee), update status (`pending` | `in_progress` | `done` | `cancelled`), due date optional.
3. **Performance dashboard** (web): counts per agent — leads assigned (period), tasks completed, attendance days clocked (read-only rollups).

### D. Admin analytics & customer data

1. **Customer** = `Lead` + extended contact fields; admin can query/filter by project interest, status, date range, assigned agent.
2. **Customer modification** writes **audit log** (who, when, field, old/new snapshot JSON).
3. **Message broadcast** builds audience from saved filter; preview count; enqueue campaign (no send without explicit admin action in MVP).

### E. Virtual number masking

1. API exposes **initiate masked session**: maps `(customer_phone, agent_id)` → provider session placeholder (MVP: stub or env-driven provider).
2. **Bidirectional** requirement captured: customer→agent and agent→customer use same virtual mapping table for the active deal window (`masked_bindings`).
3. Call **status webhooks** (stub) append to `masked_calls` for audit.

### F. Bulk WhatsApp & SMS

1. **Campaign**: draft → audience from filter → channel `whatsapp` | `sms` | `both` → queued **recipients**.
2. Worker or synchronous MVP path processes queue with **rate limiting** (configurable delay ms between sends).
3. Provider behind **`MessagingAdapter`** (Twilio / Meta Cloud API); MVP includes **MockMessagingAdapter** for local dev.

### G. Project availability & pricing

1. **Project** has name, slug, address/region (text), metadata JSON.
2. **Unit** (plot/lot): code, status (`available` | `held` | `sold`), `price_amount`, `currency`, `available_from` / `available_to` optional.
3. Field agents see **read-only** project list and units via mobile API; managers/admins can CRUD via web/API.

## Non-functional (MVP)

- JWT access tokens; refresh optional Phase 1.5.
- HTTPS only in production; secrets via Railway env.
- PostgreSQL migrations versioned in repo.

## Definition of Done (launch checklist)

- [ ] All sections A–G acceptance bullets demonstrable in staging.
- [ ] RBAC enforced on every mutating route.
- [ ] Audit log on customer updates and campaign send.
- [ ] `docs/qa-checklist-phase1.md` executed with sign-off.
