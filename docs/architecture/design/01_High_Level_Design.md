# ClearCampus F03 — High-Level Design
Design proposal v1.0 | 1 January 2027 | F02 frozen ref 9401dbb9f3f0a36fa53c71e0bf09f807529e735dbb17e511b09ee6b9884d8f69 | No production implementation.

## Purpose and architecture decision
Manage academic examination eligibility and day-to-day academic interactions for independent Indore institutions, including legitimate yearly programs. Verified v1.5 catalog provides discovery, not authorization. Select authority, institution, confirmed program, department, session/admission batch, study year, term, section and subject. Term subjects/faculty are institution-managed by coordinator and independent authorized reviewer. Preserve V2 weighted attendance, assignments, attempts, faculty signoffs and manual forwarding; enhance marks, notifications and other F02 features. No portal automation, unofficial data activation, real student data, deployment or source change in F03.

Choose modular monolith with independently deployed web/API and one relational write authority. Next.js app router (UI/SSR) + Express TypeScript API + PostgreSQL/Prisma typed access + Turborepo workspace; one optional asynchronous worker sharing domain libraries and DB outbox. Object storage private (S3-compatible/R2 abstraction, provider later). No microservice fleet, message broker, Redis or separate analytics DB required for pilot. Same-origin gateway sends /api/v1 and OIDC callback routes to API; web does not directly connect to database or authorize from UI tabs. Worker uses scoped jobs, not platform admin. SQL constraints authoritative; ORM adapter, SQL-only CHECK, indexes, triggers, RLS maintained in reviewed migrations.
Vendor-neutral deployment: web + API (Node LTS selected after compatibility/security evaluation), managed DB backups/PITR, private store + scanner, OIDC IdP and transactional email if approved. Separate dev/staging/prod incl keys and data. No paid provider or fixed production dependency versions selected; F04 must lock patched compatible stack. Prisma 6.19.0 used for proposal grammar only.

## System context diagram
See diagrams/HLD.svg and HLD.mmd. Browser→HTTPS same-origin gateway→Next UI or Express API. API resolves verified OIDC identity, scoped grant then PostgreSQL tenant transaction. Data store contains catalog, control plane and tenant operations with independent role credentials. File pipeline uses staged private object store and scanner. Outbox worker leases events and creates in-app notifications / optional approved email and exports. Separate authority aggregate service exposes only scoped non-PII rollups. External university portal only human manual forwarding; receipt recorded by authorized coordinator.

## Workspaces and boundaries
| Package | Responsibility | Must not do |
|---|---|---|
| apps/web | Role layouts, accessible selectors, status, profile, marks/attendance/tasks/clearance/reports, typed client | direct SQL, full roster to generic dashboard, trust selected URL |
| apps/api | Routing, server OIDC callback, session/grant resolve, CSRF, schema, central authz, transactions, DTOs, audit/outbox | trust arbitrary oai headers, user role strings or client tenant |
| apps/worker | Leased notification/export/scan jobs via scoped connection | trust arbitrary job tenant; unrestricted audit/PII |
| packages/domain | Pure academic rule, weighted attendance, state machine, role/action/scope, DTO | vendor-specific HTTP/DB |
| packages/contracts | API types generated from OpenAPI and validation | raw Prisma models exposed |
| packages/db | Prisma client + SQL migrations, scoped repositories and distinct connections | db push removing custom RLS/triggers, user SQL |
| packages/ui | Adapt V2 UI elements, accessible forms/tables | authz |
| packages/config | TS/lint/test/env schema, CI task pipeline | credentials committed |
| docs/design | ADR, traceability, evidence | unapproved implementation |
Web→contracts/ui; api→contracts/domain/db; worker→domain/db; domain no infra imports. Turborepo cache excludes secrets/DB operations; separate controlled migration job. Lockfile, scripts build/lint/typecheck/test/contract generate/client generate. Reuse V2 domain acceptance fixtures and UI affordances.

## Data planes
- Catalog: 12 strict v1.5 tables, approved dated projection, source evidence; no personal records. Catalog maintainer imports under separate role. Immutable release row snapshots, historical/review/gaps/conflicts in restricted governance/archive. Directory-only identities not operational seed.
- Identity/control: global principal, membership, role grant, per-grant permission subset, invitations, reviewed bootstrap/activation, break-glass. Auth pool has restricted identity credential, not general grade access.
- Tenant: activated college institution ID (not university/group). 55 tenant tables mandatory tenant_id, FK and FORCE RLS; authority from exact program observation. University-admin reporting separate aggregate service, exact verified relationship, no personal data.
- Async: transactional outbox, notifications, export/scan. File content separate private object store; metadata/status/hash in DB. Audit stable actor/grant/request ID.
- Reporting: SQL aggregates, latest accepted/published revisions, suppression and denominator; no grade warehouse in MVP. Rollups only if measured.

## Request flow
See diagrams/request_sequence.mmd. Browser sends verified session cookie, explicit acting grant, CSRF and idempotency for mutations; gateway limits body and request rate. API verifies principal/epoch/MFA/active grant via identity connection; scope resolves object chain server-side. BEGIN scoped transaction, SET LOCAL authorized tenant; check action permission and record relationship; lock and validate version, mutate + audit + outbox atomically, COMMIT; minimal DTO. No auth by selected role/tenant. Retry same idempotency key + request hash yields same safe result; mismatch 409. Outbox retries independently; storage staging not attached before scan. Return 404 out-of-scope, 403 permission denied, 409 stale, 422 business invalid, 429 rate; log sanitized request ID.

## Quality targets (not achieved)
F02 NFRs: p95 reads ≤500 ms, non-upload writes ≤800 ms at agreed staging region, 100 concurrent users, 5,000 synthetic students/institution; pages default 50/max100. Permission/clearance branch coverage ≥90% target. Pilot SLO 99.5% monthly, RPO ≤24h RTO ≤4h; backups/PITR and restore test. WCAG 2.2 AA target responsive keyboard and screen reader, loading/empty/no access and UAT. Retention/deletion approved by institutions, legal review as appropriate. F04–F10 verify CI, patched dependency security, hosted IdP/origin, concurrency/load and restore. No pilot until P0 blockers closed/approved mitigations.
