# Roadmap and F04 entry/exit gates

| Phase | Scope | Status / gate |
|---|---|---|
| F01 research v1.5 | Strict academic research seed and quarantine | Accepted baseline by project owner; research not 100% complete, 151 gaps/13 conflicts/8 statuses remain |
| F02 | V2 audit and requirements | Audit package frozen, existing risk/gap list open for implementation |
| F03 | Architecture/schema/API design | Design package; SQL/Prisma/contract/synthetic validation, no implementation |
| F04 | Foundation, monorepo, PostgreSQL/Prisma, IdP/auth/RBAC, CI | Not started, requires separate approval |
| F05 | Strict catalog + activation/academic hierarchy/coordinator subject/faculty + enrollment | Verified release, no unverified operational records; student/faculty scoped mapping |
| F06 | Attendance/marks | Policy, effective roster, marks/revision, published visibility |
| F07 | Assignments/submissions/attachments | Safe private upload, scan, immutable attempt/review |
| F08 | Clearance/appeals/manual forwarding | Tested policy snapshots, dual control, approved receipt |
| F09 | Notifications/analytics/export | Outbox, dedup, scoped aggregates/privacy and history |
| F10 | Staging full E2E/security/accessibility/load and migration rehearsal/pilot gates | Actual hosted auth, scope tests, backup recovery, reconciled migration; no live PII until authorized |
| F11 | Release/controlled migration and monitoring | Go/no-go after owner and institution approval, rollback ready |

## F04 explicit acceptance
1. Review F03 package decisions, 86-table proposal, 143-operation contract, design caveats and F02 risk priorities. Retain legacy branch and artifact hashes, no production migration. Approve IdP, database, object store, region, cost, encryption and access policies or defer unused providers.
2. Create isolated dev/staging monorepo with pinned compatible supported patched Node, Next.js, Express, TypeScript, Turborepo, Prisma and PostgreSQL. Lockfile/CI scripts, env schema and no secrets; fresh install, lint, build, types, tests, SCA/SBOM green; remediate or owner-approved documented compensating controls for high/critical risk. No demo endpoint accessible in production config.
3. Apply reviewed migration SQL to disposable **network PostgreSQL**, not ORM db push; introspection/client generation must preserve custom triggers/checks/partial indexes/FORCE RLS. Re-verify 86 table definitions (or approved traceable ADR change), PK/FK/unique/index/check/role grants and tenant negative tests. Real Prisma query transactions and pool scope tests; migrations forward/rollback rehearsal in dev, no live user DB.
4. Implement auth foundation: vetted IdP verification, explicit reviewed bootstrap, session rotation/revocation/MFA, hashed invite, scope grants and per-action ceilings, strict CSRF/origin/gateway/headers/rate/body. Test seven roles including active and inactive grants, same/cross college and authority, no self-approval, no first-user elevation, no unscoped queries; tests for every foundational route. Confirm RLS trust contract and no raw roles/user SQL.
5. Foundational API versioned DTOs/error/cursor/idempotency/audit/outbox and generated typed client; schema drift CI; transaction concurrency tests and request log correlation. Establish F05 strict import/release staging workflow; never populate real accounts or unverified operational data. File provider/scanner integration where approved; full feature phases later.
6. Evidence: commit/branch if separately authorized, exact commands and outputs, migration checksums, test trace, security risk report, remaining blockers and rollback instructions. F04 not complete if real PostgreSQL/Prisma and auth/scope tests not runnable. Production merge/deploy only when requested and separately gated.

Open design assumptions: provider/version and credential setup, institution policy/retention/delegation and privacy thresholds, actual legacy exports, source gap review, application cross-resource checks and concurrency/load/restore. Do not confuse F03 test passage with these gates. No F04 implementation in this package.
