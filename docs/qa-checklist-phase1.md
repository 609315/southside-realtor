# QA Checklist — Phase 1 MVP

Run in staging before production launch.

## Auth & RBAC

- [ ] Agent cannot `PATCH /users` or create projects
- [ ] Agent cannot access `/attendance/report` for other users (unless Manager)
- [ ] Invalid JWT returns 401

## Attendance

- [ ] Clock in stores GPS; second clock-in same day rejected
- [ ] Clock out completes segment; report shows computed hours

## Leads

- [ ] Meta webhook with duplicate `external_id` does not duplicate lead
- [ ] New lead gets task + assignment when pool non-empty

## Tasks

- [ ] Agent sees only assigned tasks (or filter correct)
- [ ] Status transitions persist

## Campaigns

- [ ] Audience count matches filter
- [ ] Send uses mock/provider per env; failures logged

## Masked bindings

- [ ] Binding created per lead + phone; list scoped to agent

## Projects

- [ ] Agent read-only: no POST/PATCH on projects/units
- [ ] Price/status visible on mobile client

## Audit

- [ ] Lead PATCH creates `audit_logs` row

## Ops

- [ ] `/health` 200
- [ ] Migrations apply cleanly on empty DB

**Sign-off:** _________________   Date: _________
