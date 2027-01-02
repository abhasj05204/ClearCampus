# F04 security and dependency assessment — 1 January 2027

Actual local audits from exact clean lockfile: npm audit --json and npm audit --omit=dev --json both returned zero known vulnerabilities (0 critical/high/moderate/low/info). Reports in evidence/. This is an advisory snapshot, not proof of secure production implementation.

## Remediation and decisions

Initial Prisma 6.19.3 candidate: four high-severity affected package entries (deepmerge-ts, effect, and parent Prisma packages). Matched Prisma 7.10.1 removed the deepmerge finding but initial audit still reported effect <=3.22.0 and mysql2 <=3.24.6 with affected parent packages. Prisma 8.0.2 CLI lacked a corresponding compatible @prisma/client@8.0.2 at time of inspection. Scoped same-major overrides: @prisma/config → effect 3.22.6; prisma → mysql2 3.27.0. Regenerated lock from clean state because existing lock did not apply override entries. Verified npm ls, clean npm ci, fresh audit zero, generate, build, real PostgreSQL SELECT 1, tests. mysql2 is CLI transitive; application uses PostgreSQL adapter only. Re-evaluate overrides/upstream patched versions in F05; no --force or --legacy-peer-deps. ESLint 9 maintenance risk: ESLint 10 attempt hit resolution conflict; maintain supported compatible toolchain update gate. Existing V2 dependencies remain in separate historical lock and were not patched or installed in new workspace. F02 37 affected legacy package entries remain a legacy-only risk; never deploy legacy as the new runtime.

## Foundation safety

API uses Helmet, strict CORS origin allowlist, no trusted arbitrary proxy, 32 KiB JSON limit, local IP rate limit, request IDs created at server boundary, centralized error DTO and sanitized log fields only, strict validation, no secret logging or identity by header. Public liveness/readiness do not return DB URL/host/password or records. Only static SQL SELECT 1 in Prisma; no user-controlled dynamic queries. Verified actor/interface requires trusted verifier and active matching grant; missing policy and permission deny. Actual IdP/session/CSRF and seven-role resource policy not implemented; no authenticated business endpoints. Frontend proxy fixed to server environment origin; no external origin from request. API/DB loopback by default. .env and private key patterns ignored; .env.example contains placeholders. CI password is a deliberately disposable isolated CI-service fixture, never a live credential. No production student data or account/secret exported. Logs include no generated temporary DB password.

## Pending risk ownership / gates

| F02 risk items | Current status | Owner / next gate |
|---|---|---|
| SEC01–03, SEC17 | Fail-closed interfaces/no privileged routes; actual OIDC and object auth not delivered | F07 identity/RBAC, negative same-/cross-tenant tests |
| SEC04–05 | No upload/task routes | Coursework/file implementation; bounded scan/private access/attempts |
| SEC06–08, SEC10 | F03 proposals and preserved V2 logic; no schema applied | F05 actual constraints/concurrency/roster; later academic/clearance tests |
| SEC09 | strict health/env validation; dates in domain not implemented | Workflow-phase date tests |
| SEC11–12, SEC18 | foundation CORS/body/rate/headers/error/request ID, no mock auth | F07 sessions/CSRF + hosted gateway/CSP/log review; distributed limits before scaling |
| SEC13 | zero new workspace known advisories using locked dependency audit | F05 re-audit/override review, legacy risks remain quarantined |
| SEC14–16 | no PII exports, logs sanitized; audit/backup/export implementation absent | Later operations/migration, privacy/retention, real restore |
| F03 tenant RLS / 86 tables | unchanged proposal, not runtime schema | F05 SQL migrations, pool scopes, negative tests |

No production deployment or actual IdP/tenant isolation claim. Browser E2E and real local DB tests are foundation checks only. Docker local engine absent; CI run required. No user secrets or paid provider changes. Do not merge unreviewed code.

Hosted CI checkout failure was a Git hash-format mismatch, not a project test failure. Native Git checkout initializes the correct object format and verifies the exact push or PR-head SHA; checkout token used only in transient fetch header and never persisted. Both checkout paths passed before the final Compose runtime check was added.
