# ClearCampus F02 — migration strategy and academic baseline contract
**Decision:** staged migration recommended, target Next.js (standard runtime) + Express + TypeScript + Turborepo + PostgreSQL + Prisma is appropriate to evaluate and finalize in F03. Not a mandate to discard working source or choose versions blindly. No database created, schema implemented, repository changed or migration executed against production in F02.

## 1. Architecture evaluation and proposed decision
| Choice | Benefits | Costs/risks | Recommendation |
|---|---|---|---|
| Keep Vinext/Cloudflare D1/R2 as full platform | Existing build and domain tests pass; low rewrite risk; hosted private demo works | Site-specific identity and deployment, current relational/tenancy gaps; huge aggregated reads, global revision, vulnerable package chain; need deep schema rewrite anyway | Preserve V2 checkpoint/read-only parity sandbox; don't expose real data until controls. |
| Standard Next.js full-stack monolith (no Express) | Fewer deployment pieces, React UI reuse, route handlers | Business API tightly coupled to UI runtime; queue/integration clients harder to separate | Valid simpler alternative if team declines API split; F03 ADR compares cost. |
| Next.js + Express TS modular API + Postgres/Prisma + Turborepo | reusable typed contracts, independent UI/API, transaction/constraints and tenant-aware data model, monorepo test/build pipelines, future worker | extra service/hosting complexity, cross-origin/security, connection pooling, schema and identity migration effort, compatibility/security risk | Preferred target subject to F03 ADR, benchmark and owner approval. Start modular monolith, not distributed microservices. |
| Retain R2 or equivalent private S3-compatible storage | preserve file workflow/object portability, avoid large DB blobs | scan, staging, lifecycle and authorization must be built; actual cloud credentials/ownership unknown | Keep abstraction; select provider later, use private and tested store. |
| Prisma vs Drizzle | Prisma typed relational client and migrations aligned with proposed Postgres; Drizzle proven existing SQL schema | ORM cannot replace DB constraints or auth; some tenant/partial/check constraints may need reviewed SQL | Evaluate Prisma with explicit SQL constraints/migrations in F03 design; no automatic D1-to-Prisma translation. |
Turborepo is a build/task orchestrator, not runtime. Exact versions and hosting/IdP are decisions deferred to compatible, patched releases and test evidence; existing npm audit findings make pinning old versions unacceptable. Next frontend native runtime must revalidate imported Vinext-specific assumptions. Express is not necessary for every app, but justified by shared role-scoped API, versioning and future delivery worker. Avoid duplicate API authority between web and server.

```mermaid
flowchart LR
 B[Web browser] --> N[Next.js role UI]
 N --> G[Same-origin gateway / v1]
 G --> E[Express TypeScript modular API]
 I[Approved identity provider] --> G
 E --> A[AuthZ + domain services]
 A --> P[(PostgreSQL / Prisma)]
 A --> S[(Private object storage)]
 P --> W[Transactional outbox worker]
 W --> M[In-app notifications / optional email]
 Q[Reviewed v1.5 strict catalog release] --> T[Staged importer]
 T --> P
 R[Review-only archive] --> V[Restricted evidence review]
 V --> T
```
Proposed monorepo: apps/web (Next UI); apps/api (Express domain/API), apps/worker (notification/scan jobs when needed); packages/domain (pure TS invariants, state transitions), packages/contracts (shared schemas/DTO), packages/db (Prisma schema, migration/seed tooling only after F03 approval), packages/ui (existing reusable components + styles), packages/config (TS/lint/test), docs (+ research artifacts referenced by release and hashes). Maintain one authoritative API and one transactional data store. Same-origin reverse proxy preferred; validate provider tokens server-side, signed session cookie or token strategy, CSRF/CORS, no header trust. Choose hosting/IdP after cost, operations, reliability and institutional review.

## 2. Preserve, improve, migrate, replace
- Reuse `app/academic.ts:80–121` clearance mathematics as pure domain parity test with policy inputs, `app/model.ts` demonstration edge-case tests; existing workflow tests are regression fixtures (not production auth test). Reuse UI elements/styles, print and familiar role workflow, clean componentization and accessibility. Preserve original source, git history, docs and all v1.5 artifacts.
- Improve current action validations into reusable schemes and service methods, primary/foreign key enforcement, independent auth and scope guards. Standard role navigation and API pagination. Retain R2 through storage interface if feasible; add controlled lifecycle/scan.
- Migrate operational data D1 → Postgres only after written migration approval and authorized export; don't assume any live records even exist. Separate demo. Never join on normalized name alone or generate missing university/department/faculty facts.
- Replace bootstrap, unsafe origin trust, one email/college limitation, global revision/event ID, mutable overwrite submission, direct full dataset endpoint and class free-text fields.
- Migrate in an isolated environment on separate branch later, no production code modifications as part of this phase.

## 3. Academic baseline — exact inputs and independent check
Recovered release: ClearCampus_Phase1_Research_Package_v1.5.zip (SHA-256 4eb13203f4be06e5b7e75452916dd77687e1cb40c2ad35fb5d9da926021d8663), ClearCampus_Verified_Seed_v1.5.zip (SHA-256 5310bdaafeb49a037cd0e50881f80be5b3f60b2b93519c2862e6da78e870b141). 189 manifest hashes and lengths verified. All 26 embedded seed files exactly match separate seed archive. F02 independent 6,666 checks: CRC, IDs/counts/FKs, unchanged facts, safe projection, program scope, partitions. Prior v1.5 audit 172,261 structural checks on 26 normalized tables/12,417 rows; SQLite constrained import, not live Postgres/Prisma. 
| Strict seed table | Rows | Semantics |
|---|---:|---|
| data_sources | 65 | official provenance references |
| states | 2 | reference geography |
| districts | 3 | reference geography |
| universities | 8 | award authorities: RGPV, DAVV, IIT Indore, OU, SAGE, AKU, NMIMS, RU (as seed labels) |
| college_groups | 13 | group identity only, NOT scope |
| colleges | 27 | verified teaching institution identity linked to strict observations |
| college_affiliations | 14 | dated affiliated relationship |
| institution_relationships | 16 | constituent/self-awarding relationship, not fake affiliation |
| courses | 20 | catalog degrees |
| specializations | 96 | normalized catalog branches |
| departments | 27 | official verified department records only |
| college_programs | 215 | verified 2026–27 OFFERED_CATALOG observations, NOT actual student enrollments |
| Total | 506 | stable IDs, source and date metadata |

Of 215 offering observations, 142 specify semester, 73 UNSPECIFIED; 126 original department IDs safely nulled in strict seed because linked department is not in verified department subset (F02 reproduced projection, no other changed fields). Nullable values stay NULL; do NOT invent year/semester system, duration or department. 83 intake basis null; 37 AICTE_APPROVED_2026_27, 91 AICTE_DASHBOARD_2026_27, 4 INSTITUTION_PUBLISHED_2026_27. Do not equate all intake with sanctioned capacity or enrollment. The 215 observations are not necessarily distinct canonical operational offerings: maintain raw observation IDs and provenance, institution review canonicalizes duplicates/cross-session claims. 
Research full inventory 80 institution records (79 Indore, 1 Ujjain research boundary), 14 authorities, 939 program observations. 27/215 strict, 53/724 review. Verified identity discovery directory 52 institutions and 60 authority links is NOT enrollment permission. 151 gaps, 13 open conflicts and 8 unknown institutional statuses remain; Phase 1 is structurally valid, coverage incomplete. No new claims or resolutions in F02. Keep review partition and conflict register immutable; separately manage any later reviews. 

### Import contract for later implementation
1. Verify archive checksums and every manifest path; validate CSV/JSON representation/ID/source fields. Stage strict release only, separately store research/review source artifacts in restricted location; no bulk import research JSON as production.
2. Use declared order: courses → data_sources → specializations → states → college_groups → districts → colleges → universities → college_affiliations → departments → institution_relationships → college_programs. Verify actual schema constraints/order in F03 design. Preserve stable UUIDs, not new invented names. Research observation provenance explicit release/date/source/basis/status.
3. Runtime operational eligibility separate: is_verified_catalog AND session valid AND institution activation/approved applicable affiliation AND confirmed offering. Public verified discovery may be read-only; directory-only identities and historical records never selectable for enrollment. Program relationship resolves exactly one authority for selected effective scope, including self-awarding relationships. No inferred authority when affiliation is null; resolve via verified constituent link or hold.
4. Staging acceptance: exact 506 strict rows across 12 types, 215 strict IDs and 27 institutions, no orphan FKs, no crossing partitions, 126 null departments retained, 73 unspecified term systems held for confirmation; all 724 review-only programs and 53 review-only college IDs excluded from active selection. Re-import same release idempotent, publish new release as transaction with reviewer; never overwrite prior source observation. 
5. Historical/older-session facts stay read-only with validity labels and access controls. Unverified/conflict/unknown records in review queue with evidence URL/reason/owner/date; allow review to promote only from new scoped official evidence and independent signoff. Institution-managed data (11 field groups) comes from verified admin/coordinator/faculty, not scraped: actual legal onboarding, academic calendar/cohort, sections, curriculum applicability, term subjects, faculty mapping, rosters, policy, attendance/marks, submissions and clearance. Prior Phase 1 candidate curriculum is not operational seed. 
6. Release audit bundle links immutable evidence, hashes, manifest, row counts, current validity and reviewer. Future updates no silent deletion; expire offerings or version catalog and keep enrollment history. User selects university → college → offering → department → session/cohort/year/term → section → subject; verified public discovery separate from operational access.

## 4. Logical relationship plan (not new DDL)
F03 must design table names/counts, data types/constraints/migration order and ERD; no fixed final table count imposed here. Logical groups:
- Catalog geography, sources, release, university/authority, college group, institution, affiliation/constituent relationship, course, specialization, department, offering observation; confirmed program offering links dated evidence.
- Auth identity, profile, institution membership, scoped role grant, invitation and role history. Separate university/department/coordinator/teacher scope.
- Academic session, calendar, cohort, study year/term, section, enrollment, curriculum version, subject, subject offering, subject enrollment, teaching assignment. 
- Attendance policy and applicable calendar/session or monthly entry + revisions/lock; assessment/marks + published version; task, submission attempt/review, file; exam cycle/rule version, clearance case, requirement/signoff, snapshot/approval, forwarding/exception/correction.
- Audit events, outbox, notifications, delivery attempts, migration crosswalk, reviewed data staging. Optimize only after query plan tests. 
Core join example (conceptual): verified authority.id → effective college_affiliation.university_id OR institution_relationship; join institution.id → confirmed_program.offering + authority id → academic_cohort/program → academic_term/session/year → section → subject_offering → teaching_assignment and subject_enrollment. For student view join active identity→membership→person→enrollment→section/offering, intersect with selected authority and published status. Faculty uses teaching assignments; Coordinator uses class grants; HOD department. Never fetch all then filter client; DB filters and backend scoped DTOs. Parameterized query, deterministic pagination by name/id, tenant+fk/date indexes, API schema. Academic facts and user authorization intentionally distinct.

## 5. Legacy operational data crosswalk & parity controls
| V2 source | Target mapping / evidence |
|---|---|
| owner | reviewed platform admin identity+grant; no bootstrap fallback |
| colleges | stable old ID → verified catalog institution/activation crosswalk; ambiguous names quarantined; preserve group |
| classes | map free-text to confirmed program/department, session/cohort/year/term/section; do not infer study year or admission if ambiguous |
| people | verified identity+profile+membership+role grant; uniqueness review, preserve old code, PII minimized, inactive state |
| roster | effective enrollment/coordinator grant, historical status unknown separately flagged |
| subjects | versioned subject/section offering; subject code unknown not fabricated; manual confirm |
| staff | teaching assignments; source/current scope known, dates only if recorded; review missing periods |
| work | assignment/task + published requirement version, deadline parsing and type |
| answers | initial legacy attempt/status + file reference, preserve latest only if old versions truly absent; do not recreate missing attempts |
| attendance | monthly records mapped to valid term/subject/enrollment, raw totals and legacy policy checks; compare actual weighted rate where applicable |
| signoffs | subject clearance with legacy display actor; stable actor mapping if verified, otherwise legacy provenance + review |
| forms | approved/forwarded legacy status and stamp; if receipt absent label unrecorded, not fabricated; preserve immutable snapshot evidence limitations |
| events | legacy audit events with original ID/time/text stored separate append-only provenance; PII review |
| clearance_records | demo only separate dataset, never production seed or grades |

## 6. Staged migration and rollback
A Freeze: archive repository commit, lockfile, existing tests and research package. Retain running V2 unchanged. Inventory actual authorized D1/R2 data only in later approved migration; decide no-live-data vs migration based on evidence. 
B Design F03: physical ERD, complete constraints and indexes, role-scope model, seed schema mapping, threat model, API contracts, ADR, reversible migration and acceptance tests; no implementation in F02.
C Later isolated implementation: setup monorepo, auth guard/permission framework, DB and import in dev/staging, parity tests before UI switch. Dry-run legacy export on authorized snapshot; hash row and object manifests, encrypt and restrict access. Run transform with mapping report, reject orphan/ambiguous record, no silent coercion. 
D Reconcile: exact counts by table/status/tenant, crosswalk every legacy record to migrated/quarantine, attendance/clearance equivalence on unaffected cases, file SHA and object ownership, review quarantines before activating; performance and security gates. 
E Cutover with approved maintenance window: explicit write freeze, final delta/export, restore dry-run validation, switch gateway after pass, monitor errors/status; no unsupported dual-write consistency. If failure before switch keep V2. If after switch freeze new writes, retain journal/new writes and reconcile or restore approved point, no unreviewed destructive rollback, no dual divergent histories. Approval by owner and institution. 
F Retirement only after retention period, restore drill and signed reconciliation; archive V2/source/legacy data safely, revoke unused credentials. Keep source and evidence through project lifecycle.
