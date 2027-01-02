# ClearCampus — updated roadmap after Phase F02
This is an audit-informed proposed sequence, not percentages, implementation or started phases. Phase 1 conditional research baseline remains v1.5; F02 documentation closes based on actual audit, not security clearance. F03 is next and requires explicit go-ahead. User's prior directive to preserve GitHub and not begin F03 honored.

| Phase | Work | Exit gate / dependencies |
|---|---|---|
| F01 | Phase 1 research handoff | Prior v1.5 delivered: strict 506 rows/215 observations; 151 gaps/13 conflicts/8 statuses quarantined; research not exhaustive |
| F02 | Existing repository audit + requirements | 9 deliverables, baseline evidence, actual tests and validation, blockers documented; no source changes |
| F03 | Architecture & database design (design only) | Approved ADR, ERD, final logical & physical table/column inventory, PK/FK/checks/indexes/tenant isolation, seed mapping/quarantine, API contracts, roles, state machines, threat model, migration/rollback plan, acceptance tests. Explicit approval BEFORE implementing |
| F04 | Repo foundation, authentication/security and DB infrastructure | Reproducible monorepo, CI lint/types/build/tests; identity no first-user admin, scopes and authorization negative tests; Postgres migrations/seed staging later after F03 decision; critical/high dependency remediation or documented mitigation; no live data |
| F05 | Verified academic catalog & academic operations | authority→college→course/branch→department→session/cohort/year/term/section, current verified seed + restricted review, licensed/verified institution onboarding, scoped membership/import/enrollment, coordinator subject–faculty mapping draft/review/publish. Exact ID counts + dropdown/institution acceptance tests |
| F06 | Attendance and marks | approved policies, active applicable roster, validated monthly/session counts and marks, review/publication, weighted boundary and lock/correction tests, no student drafts/peers |
| F07 | Coursework, submissions and file safety | task requirements, due windows, secure storage/scan/review/versions, physical workflows; file and cross-scope tests; original V2 assignment parity |
| F08 | Examination clearance | policy/cycle version, per-subject signoff, pending/ready/approve/supersede/forward, manual evidence, idempotency, audit; 75% parity fixture and exception tests |
| F09 | Notifications, analytics, search/export | outbox delivery retries, role-scoped reports with denominators and no leakage, privacy-preserving export, user workflows |
| F10 | Full QA, migration rehearsal, pilot readiness | secure staging IdP, all-role E2E, accessibility, performance targets/load, dependency rescan, backup/restore, authorized export/crosswalk/reconciliation, rollback drill, institution UAT; no real pilot if P0 risk remains |
| F11 | Approved release & operations | separate user authorization; deployment/monitoring and pilot limited to activated institutions; escalation/support, retention & incident plan, versioned research refresh |

## P0 dependency order
- Security boundaries: G01/G02/G15/G22/G25/G26/G28/G30, SEC01/02/03/04/05/06/07/08/10/11/13/15/17. No live student data until resolved/approved controls.
- Data design: G03/G04/G23/G24/G32/G36. F03 must define source lineage, ID crosswalk, uniqueness, authority and program scope, operational-vs-research spaces. 
- Parity: preserve V2 tests and cover original workflow before replacement. F04/05 foundation precedes F06/F07; F08 requires attendance, marks if policy, submission and role layers. F09 outbox can be designed early; feature delivery after domain event contracts.
- UX design must be planned throughout F05–09 (responsive, accessible, role-oriented), not bolted onto F10. 
- No schedule or completion percentages promised; estimates after F03 technical decisions, institutional policy and deployment ownership.

## F03 acceptance checklist (next prompt boundary)
1. Read F02 reports and original repository + v1.5, do not redo completed research. Freeze inspected commit and exact source hashes.
2. Produce approved target architecture ADR comparing current Vinext vs standard Next + Express; dependency and identity decisions, shared tenancy, hosting assumptions, compatibility. Lock F03 technical choices or explicitly defer unresolved provider decisions.
3. Design a **complete PostgreSQL model** as documentation: table count and field-level dictionary, keys/FKs/indexes/constraints, relationships/cardinalities, academic offering/affiliation validity and membership scope, version histories, state/check invariants, tenant isolation strategy, all roles, all operational modules. Separate data sources/staging/quarantine from production. No destructive migration or direct prod access.
4. Define how data is joined and fetched: authority/college/offerings/department/cohort/year/term/section/subject chain; backend scoped queries, pagination, role ACL, typed API contracts and examples. Demonstrate synthetic use cases (AIML year 2 section 1; yearly program; cross-affiliation; missing department).
5. Map every v1.5 strict table and operational legacy table; import/reconcile 506 strict records in design acceptance; 724 review programs/53 colleges excluded, 151 gaps/13 conflicts/8 statuses retained; null and unspecified preserved. No invented data. 
6. Define security controls and threat model for all SEC items, dependency remediation testing, identity/role grant workflow, audit/outbox and file lifecycle; versioned attendance/marks/clearance policy.
7. Define migration sequencing, dry-run and rollback, tests and query/index budget. No live data or GitHub change unless separately authorized. 
8. Deliver ER diagrams, data dictionary, architecture/ADR, API spec, migration plan, security design, acceptance matrix and F03 validation report for review. F03 itself is a design phase; F04 implementation only after approval. 
