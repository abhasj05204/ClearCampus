# Architecture Decision Records (proposal)
| ADR | Decision | Alternatives/reason | Consequence and review |
|---|---|---|---|
| 001 | Next.js UI + Express modular monolith API | Full Worker/React retention lower short-term cost but F02 integrity/auth gaps; Next-only fewer processes but independent API clients; microservices excessive | Separate deployables; reuse V2 UX/tests; measure pilot |
| 002 | PostgreSQL normalized + Prisma typed adapter; reviewed SQL canonical | MySQL viable; PG composite FKs/RLS fit; ORM-only cannot express all | Verify custom rules through migration/introspection; compatible versions |
| 003 | College tenant, university authority-program scope | University tenant duplicates multi-affiliated college people; program tenant fragments roster | Exact authority lineage and aggregated UA; RLS + resource policy |
| 004 | OIDC + server session + explicit bounded grants | Password store/header trust/role union cause security burden | MFA/invite/review/CSRF and live IdP configuration |
| 005 | Separate strict evidence/activation | Direct discovery enrollment or guessed curriculum unsafe | Release, quarantine and college confirmation |
| 006 | Effective dated cohorts/terms/curriculum/map revisions | Flat class strings or mutable roster loses history | More joins; preserve historical IDs |
| 007 | Coordinator manual proposals + independent reviewer | Auto-syllabus inaccurate, unreviewed publication unsafe | HOD/CA confirmation and prospective teacher changes |
| 008 | Versioned state + atomic audit/outbox + immutable history | Global revision blocks unrelated writes, overwrites erase evidence | Locks, idempotency, retries and race tests |
| 009 | Private objects + scan | DB blob adds backup load; public links leak | Intent/checksum/scan, retention; provider later |
| 010 | Manual portal forwarding | Unapproved automation/credentials risk | Record approved case/receipt, no portal integration claim |
| 011 | SQL aggregate/paging, no broker/warehouse ahead of pilot | Extra infrastructure premature | Index/query budget and suppression, outbox leases |
| 012 | Turborepo + TypeScript shared contract | Unrelated repos risk drift; unstructured monolith weak boundaries | Shared packages and CI; lock patched versions F04 |
| 013 | Incremental migration/archive and rollback | Big bang risks orphaned history and lost behavior | Rehearsal/crosswalk/reconciliation, explicit cutover |
| 014 | Defer hosted provider/version choice | Cost/privacy/security and compatibility review needed | F04 choose regions, storage/scanner/IdP/DB and Node/Prisma |
| 015 | Embedded PostgreSQL 17.5 for design validation | Static syntax insufficient, hosted DB outside design | PGlite constraints + Prisma grammar, not production proof |

Official references consulted: https://pglite.dev/docs/about ; https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/unsupported-database-features ; https://www.prisma.io/docs/orm/v6/more/troubleshooting/check-constraints ; https://nextjs.org/docs/pages/guides/authentication . Version selection remains open.
