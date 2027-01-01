# ClearCampus F02 — feature completeness and prioritized gap matrix
Statuses are qualitative and evidence-based, not completion percentages. **Present** = source and/or tested path exists, not production-ready; **Partial** = implemented with required gaps; **Missing** = absent from inspected application; **Unverified** = cannot establish in current environment. P0 = release blocker/security/data integrity; P1 = core functional MVP; P2 = scale/polish/optional. SRS IDs refer to 03, work phase IDs to 08.

| Gap | Area | Current V2 / evidence | Target and acceptance | Status | Priority / phase |
|---|---|---|---|---|---|
| G01 | Platform identity | First user becomes owner; trusted headers, P01 and HTTP | Explicit provisioned super admin; verified identity, reject spoofed headers, session revoke (FR01) | Partial | P0 F04 |
| G02 | Scoped authorization | Four stored roles + root; college filters, P02/P04/P05/P06 | Seven roles, membership AND resource scope, deny default; read and write tests (FR02) | Partial | P0 F03/F04 |
| G03 | Academic directory | College group/name free text, no university | Verified seed release, authority-first selection, evidence metadata (FR03) | Missing | P0 F03/F05 |
| G04 | Quarantine | No catalog import or review lanes | 724 offerings, 53 institutions stay review-only; 151 gaps/13 conflicts/8 statuses tracked (FR04) | Missing | P0 F03/F05 |
| G05 | Institutional onboarding | Root manual college/account | Verified institution owner and authority scope; no auto-enroll (FR05) | Partial | P0 F04/F05 |
| G06 | Academic hierarchy | Class free-text, term 1–99 | Program/course, department, cohort, session, year, term, section validated IDs; year/semester rules (FR06) | Partial | P1 F05 |
| G07 | Promotion & transfer | Assign class, old roster kept, no effective end | Effective-dated enrollments; next term/year preserves history, transfer/repeat/elective exception (FR07) | Partial | P1 F05 |
| G08 | Coordinator ownership | Only Admin Academics can Add subject & Assign faculty; P03 | Coordinator draft and submit assigned class timetable; HOD/admin review then publish (FR08) | Partial | P1 F05 |
| G09 | Faculty mapping | staff subject/person many-to-many; no dates, removal | Multiple teachers, primary/secondary scope, replacement dates, subject-specific enrollment (FR08) | Partial | P1 F05 |
| G10 | Account import | CSV split, max 40, batch rollback; one email/college | Validated quoted CSV, preview, dedupe/approval, invitations, membership status (FR05) | Partial | P1 F04/F05 |
| G11 | Attendance | Monthly counts with weighted 75%, zero month, close/reopen; test pass | Policy version, per-session/month input, no silent absent/missing, correction/lock, active roster (FR09) | Partial | P1 F06 |
| G12 | Attendance statuses | Inactive counted P12; no withdrawal date | Effective roster as-of date, completeness only applicable periods, guard invalid values | Partial | P0 F06 |
| G13 | Marks | No assessments/marks rows or pages | Assessment scheme/max marks/weights, drafts/publish, student own, correction/audit (FR10) | Missing | P1 F06 |
| G14 | Coursework | Publish tasks, accept/return, physical; original test pass | Due date/time timezone validation, drafts/publish, compulsory vs optional, extensions (FR11) | Partial | P1 F07 |
| G15 | File safety | Extension and 10 MiB check only P08; R2 private lookup | Stream limits, type/content validation, scan quarantine, scoped download, retention (FR12) | Partial | P0 F04/F07 |
| G16 | Submission history | One answer overwritten, old object remains P09 | Immutable attempts, reviewed attempt ID, versioned feedback, safe garbage collect (FR12) | Partial | P1 F07 |
| G17 | Clearance eligibility | Signoffs, attendance closure, exact 75%, approval and manual forwarding | Versioned policy; cycle/state machine, full prerequisites, snapshot and explicit authorized exceptions (FR13) | Partial | P1 F08 |
| G18 | Reopen/appeal | No exception, approved forms freeze class; no correction workflow | Dual-control corrections, invalidate/supersede approval with audit; no deletion (FR14) | Missing | P1 F08 |
| G19 | Exam forwarding | Manual mark forwarded, print; no receipt/reference | Manual forwarding with verified actor/time/reference/receipt; no automatic portal action (FR15) | Partial | P1 F08 |
| G20 | Notification | UI transient feedback only | In-app events, deduplicated outbox, optional verified email, retries/preferences (FR16) | Missing | P1 F09 |
| G21 | Analytics | Overview, status, activity/CSV | Scoped aggregates, counts/denominators, freshness, privacy threshold, export audit (FR17) | Partial | P1 F09 |
| G22 | History/audit | Global event ID; last 200; actor display name/email | Append-only actor IDs, before/after reason, audited access/export, per-resource version (FR18) | Partial | P0 F03/F04 |
| G23 | Referential integrity | 14 tables, zero FKs; orphan accepted | PostgreSQL FK, unique and check constraints, scope and temporal rules (NFR01) | Partial | P0 F03 |
| G24 | Concurrency | Global revision blocks unrelated writes; batch prevents stale event (P10) | Tenant/resource optimistic version + transaction, idempotency and outbox (NFR02) | Partial | P0 F03/F04 |
| G25 | Dependency vulnerabilities | npm audit 37 entries incl 4 critical | Remediate or approved reachability mitigation; CI scan/SBOM (NFR03) | Partial | P0 F04 |
| G26 | Lint/CI | 4 errors/4 warnings; no CI or unified test | Lint/types/build/test/security gates with pinned Node and lockfile (NFR04) | Partial | P0 F04 |
| G27 | Performance | full college or all-college tables on GET, global revision | Paginated resource endpoints, indexes, budgets, load testing (NFR05) | Partial | P1 F04/F10 |
| G28 | Privacy/resilience | no retention, DR, export controls specified; local only | minimal PII, secure identity, backups/restore, retention, incident runbook (NFR06/07) | Partial | P0 F03/F04/F10 |
| G29 | User interface | Existing 3 pages and role-conditioned tabs; build & HTTP pass | responsive separate role routes, loading/error/empty, keyboard & screen-reader tests (NFR08) | Partial | P1 F05–F09/F10 |
| G30 | Deployed integration | Hosted authentication, real university portal, production backups untested | Staging IdP security, tenant isolation, rollout UAT; no portal integration without approval | Unverified | P0 F10 |
| G31 | Search/profile | Local full payload search/filter | Scoped indexed catalog/person search; minimum profile fields, clear no-access states (FR19) | Partial | P1 F05 |
| G32 | Migration | No target stack, D1 seed separate | Reconciled migration with id crosswalk, checksums, rollback rehearsed (NFR09) | Missing | P0 F03/F10 |
| G33 | Configuration | Hard-coded calendar, storage and policy | versioned config with approval, institutional differences represented, no claims of syllabus truth | Partial | P1 F03/F05/F06 |
| G34 | Demo separation | Owner-only sample API and fictional snapshot | Dedicated demo namespace/non-production, cannot copy sample into student records | Present | P1 F04 |
| G35 | Accessibility/observability | basic labels, feedback, Worker observability flag; no audits | measured WCAG 2.2 AA target, structured logs, SLO/alerts, redaction | Unverified | P1 F10 |
| G36 | Current academic intake basis | Source observations separate in v1.5, none implemented | source date/basis disclaimer; never present as enrollment or approved capacity unless specifically verified (FR03) | Missing | P0 F05 |

Critical ordering: G01/G02/G03/G04/G23/G24/G25/G28/G32 first. Core original workflow parity G11/G14/G16/G17/G19 must remain through migration. No production pilot if any P0 blocker remains. Each gap is closed only by linked implementation, tests and review, not by the existence of this document.
