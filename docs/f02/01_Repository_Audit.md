# ClearCampus F02 — Existing repository audit
**Audit date:** 1 January 2027 (India) · **Scope:** source inspection and disposable local execution only  
**Repository:** https://github.com/abhasj05204/ClearCampus · branch main  
**Inspected commit:** `9401dbb9f3f0a36fa53c71e0bf09f807529e735dbb17e511b09ee6b9884d8f69` (exact object ID returned by this checkout; 64 hex characters).  
**Baseline:** original V2 source, 133 tracked files, two visible commits. Previous commit `ea76dca1372076dea4da3a2a6535bc07c7ee364fabb70511c62ddf9410cc76bd`. No production files edited or pushed.

## Executive finding
V2 is a functioning early-stage clearance portal, not an empty repository. Its two existing tests, TypeScript check and actual production Worker build pass. Local Worker HTTP routes respond, and three existing D1 migrations replay. However, lint fails, dependency audit contains critical/high findings, and the private-site bootstrap and trusted-header model cannot be treated as a general multi-institution authentication design. A real, verified Phase 1 directory is available but not connected to V2. Distinct university, HOD and authority-scoped roles, normalized catalog, marks, semester mappings and notification systems are missing. Retain proven clearance domain rules and visual elements; incrementally migrate the platform, not a wholesale UI rewrite.

## Architecture as implemented
```mermaid
flowchart LR
 U[Browser: home workspace / guide / owner demo] --> W[Vinext React + TypeScript Worker]
 W --> A[Hosted identity headers]
 W --> C[GET/POST /api/campus]
 W --> D[GET/POST /api/record: demo]
 C --> S[service.ts authorization + business rules]
 S --> DB[(D1 SQLite)]
 S --> R[(R2 files)]
 D --> DB
 D --> R
```
- Framework: React 19.2.6, Next package 16.3.4, Vinext 1.0.0-beta.5, Vite 8.0.13, Cloudflare Worker/Wrangler 4.92.0; package name site-creator-vinext-starter. TypeScript 5.9.3. Actual runtime is Vinext, not a standard Next Node server. Single package, 24 direct runtime and 20 direct development dependencies; 894 lockfile entries including root.
- UI: `app/page.tsx` (1,435 lines) central client workspace, Home, Academics, People, Attendance, Coursework, Clearance, Activity; `app/demo/page.tsx` fictional owner-only API demo and `app/guide/page.tsx`; Tailwind/custom CSS/shadcn components. Dropdowns are college/class/subject, not university-first. All state fetched together; no route-level data pagination. Print via browser, CSV export with basic formula neutralization; no separate marks module. Preserve UI assets and testable computation; extract role pages, reusable components, accessible forms and typed client.
- Backend: `worker/index.ts` dispatch, `app/api/campus/route.ts` and `service.ts` (614 lines), `app/api/record/route.ts` (119 lines). SQL bound parameters for values and fixed internal identifiers. Read aggregates 13 tables, mutable client state is re-fetched server-side; action switches validate records and roles. Mutations queued in a D1 batch with event insert. R2 storage is separate. No Express service, API versioning, OpenAPI, queue worker, scheduled jobs, email provider or production database export.
- Auth: `app/chatgpt-auth.ts:21–39` uses dispatch-injected user id/email; `service.ts:24–54` first signed-in actor pins owner, later users matched by email and stable site ID. Private provisioning assumption documented. No independent OIDC verifier, invitation/role-grant lifecycle, MFA policy or cross-college role memberships in source. A raw direct local Worker accepts synthetic auth headers (HTTP probe); hosted proxy behavior NOT verified. Do not expose direct origin or port this trust model.
- Runtime config: `.openai/hosting.json` binds D1 DB + R2 BUCKET, `vite.config.ts`, `worker/index.ts`, `next.config.ts` empty shell; generated Wrangler config uses local emulation. No tracked CI workflows; environment-specific hosting and scripts are not generic deploy config.

## API inventory
| Endpoint / method | Actual behavior | Controls and gaps |
|---|---|---|
| GET /api/campus | Aggregated Portal, or file by query key | actor checked; filters by college, class/subject and role; no-store; payload too broad for large scale; return DTOs by resource in future |
| POST /api/campus | FormData action + current revision | requires X-Campus=workspace; server re-reads, checks role and scope; batch event; 403 for rejections, 409 generic conflicts/errors; no schema-bound contracts or structured errors |
| GET /api/record | Owner-only sample snapshot/history or file | isolated demo storage; not a production clearance record |
| POST /api/record | Demo submit, attendance, review, approve, forward | owner, X-Campus=demo, compare revision and insert-or-ignore snapshot |
| GET /, /guide, /demo | HTML shell/guide/demo | signed-in data via protected API; 200 on shell is not authenticated UI verification |
| hosted sign in/out | dispatch URLs, local starter mock in development | no independent login route; not portable authorization |

Action map from service: Add/Edit/Toggle college; Create/Update class; Add/Edit/Toggle account; Import students; Assign class; Add subject; Assign faculty; Close/Reopen attendance; Save attendance; Publish task; Submit/Accept/Return; Clear subject; Approve/Approve ready; Mark forwarded. No removal/update workflow for many mappings, no undo/exception pathway, no exam-cycle definition beyond class term. Use server action semantics as parity reference rather than string actions as long-term API contract.

## Existing data model — 14 tables
| Table(s) | Purpose and cardinality | Next design decision |
|---|---|---|
| owner | First actor; singleton assumed | retire bootstrap; explicit audited platform role grant |
| colleges | group/name text, contact, active | map verified institution IDs, quarantine ambiguous matches; real awarding authority relationships |
| classes | college + department/program/course/cycle/term/section/session/start/end/closed, unique composite | distinguish program offering, department, admission cohort, academic session, study year, curriculum version, term, section |
| people | single college, one role, globally unique email, college code; text permissions | identity distinct from person profile and effective-dated memberships/role grants |
| roster | room/person unique; student/coordinator membership | separate student enrollment and coordinator assignment |
| subjects; staff | room/name unique; subject/person unique | subject catalog + term section offering + dated teacher assignment |
| work; answers | task, deadline, file; one mutable answer per task/student | task + requirement, immutable attempt/review, file metadata |
| attendance | subject/student/month unique, attended/total | calendar/session + attendance aggregate or event; versions and corrections |
| signoffs; forms | one signoff per subject/student; one form per room/student | policy version, actor ID, snapshot, approval/forward state and evidence |
| events | numeric global revision; actor/details/time | append-only per tenant audit stream plus resource revision |
| clearance_records | JSON snapshots, separate sample | retain isolated demo; never merge with production students |

Three migrations under `drizzle/` replay in Python SQLite and Wrangler local D1. Database integrity check returned ok, but no declared foreign keys across all 14 tables. Orphan roster insertion succeeded even with foreign_keys=ON (audit evidence). Unique indexes exist on multiple business keys; no relational guarantee that room/person/subject reference real rows or share tenant. No live D1 inspection, no private user data accessed. `db/schema.ts` and migration files are actual implementation; Phase 1 draft Prisma is not a deployed database.

## Executed verification
| Command / check | Result | Evidence |
|---|---|---|
| npm run install:ci | PASS, 683 installed; deprecation/lifecycle warnings | install.log |
| node tests/clearance.mjs | PASS exit 0 (weighted calculation, 75% boundary, empty attendance) | clearance.log |
| node --import tsx tests/workflow.mjs | PASS exit 0; synthetic Node SQLite adapter | workflow.log |
| ./node_modules/.bin/tsc --noEmit | PASS exit 0 | typecheck.log |
| npm run lint | FAIL exit 1; 4 errors + 4 warnings | lint.log |
| npm run build | PASS exit 0; Vinext stages incl RSC/client/SSR | build.log |
| npm ls --all --json | PASS exit 0 | dependency-tree.log |
| npm audit --json --audit-level=low | FAIL exit 1; 37 package entries (4 critical, 14 high, 18 moderate, 1 low) | npm-audit.log/json |
| Wrangler local existing migrations | PASS; local only | local-migration.log |
| Local built Worker HTTP | /, /guide, /demo 200; anonymous /api/campus 401, /api/record 403; synthetic direct header 200/root | http-smoke.log, local-worker.log |
| Extra local domain probes | 12/12 observations reproduced; some deliberately document gaps | probes.mjs/log |
| Independent Phase 1 archive check | PASS 6,666 checks; 189 hashes, seed exact parity, FK/partition | baseline-validation.json |
| Git preservation | HEAD unchanged and tracked diff empty | repository-snapshot.log |

Testing environment Node 24.24.0, npm 11.21.3; no scripts were repaired to obtain passes. tsx currently transitive through drizzle-kit/Vite; pin as explicit dev dependency if keeping tests. Lint: demo page effect state and internal anchor; guide internal anchor; workspace effect state; missing effect dependency in demo/workspace, unused CheckCircle2/ArrowLeft. No standard npm test or typecheck script, coverage threshold, Playwright suite or CI pipeline. Build warns that dynamic route classification cannot be inferred statically. Existing workflow test covers data scoping, unauthorized mutations, rollback of invalid CSV, monthly closure, returns/resubmissions, 75% eligibility, forwarding, inactive user deny. It does not establish deployed authentication, all-role coverage, visual responsiveness, load/performance or vulnerable package reachability.

## Decision summary
Retain: clearance math and acceptance tests, server-side authorization intent, per-class subject and faculty assignment idea, quarterly/term history, assignment/physical verification flow, return feedback, print/export design, known good UI components. Improve: authorization scope, upload validation/history, monthly attendance policy, audit details, DTOs, error handling, account onboarding, frontend accessibility. Migrate: normalized catalog, class/cohort/term enrollments, D1 relational operational data, backend contracts, identity and infrastructure. Replace: private first-user owner bootstrap; generic header trust outside hosted dispatch; global revision and full snapshots at scale; production reliance on demo; vulnerable deps only via reviewed compatibility changes. No unsupported assertion that production is secure or feature complete.
