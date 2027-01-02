# ClearCampus — F04 development foundation

ClearCampus digitizes academic operations and examination clearance. F04 establishes a runnable Turborepo foundation; it does **not** implement live student records, academic selection, authentication, clearance or the 86-table production database. V2 is preserved separately.

## Quick start

Prerequisites: Node 24 LTS (tested 24.24.0), npm 11.21.3, Docker Engine + Compose v2 or a local PostgreSQL 17 server, and Git. No paid cloud resources needed.

1. Clone the F04 branch, then run npm ci in the repository root.
2. Copy .env.example to .env; choose a unique local PostgreSQL password. Start the local development database:

       docker compose up -d db
       docker compose ps

   Alternatively create an empty database using your existing PostgreSQL installation. Compose defaults to host port 5433; for your pgAdmin server on 5432 update the API URL. Never use production data.
3. Copy apps/api/.env.example to apps/api/.env and update DATABASE_URL (URL-encode password special characters); copy apps/web/.env.example to apps/web/.env.local. On PowerShell use Copy-Item, on Bash use cp. Then run:

       npm run dev

   Web: http://127.0.0.1:3000. API: http://127.0.0.1:4000/api/v1/health and /api/v1/ready. The foundation workspace calls a same-origin proxy and reports actual status. Liveness can work with DB down; readiness must report unavailable. Stop via Ctrl+C; docker compose down retains volume.
4. Production build and checks:

       npm run ci
       npm run test:legacy
       npm run build
       npm run start --workspace @clearcampus/api
       # In a separate terminal:
       npm run start --workspace @clearcampus/web

   For DB and browser smoke, export DATABASE_URL in your shell using the same empty local database, then:

       npm run test:db
       npm exec -- playwright install chromium
       npm run test:e2e

   Playwright can use an existing Chromium executable via PLAYWRIGHT_CHROMIUM_EXECUTABLE. Stop pre-existing apps before e2e; tests start independent production build servers on ports 3000 and 4000.

## Structure

| Directory | Scope |
|---|---|
| apps/web | Next.js App Router, Tailwind, reusable shadcn-style UI, live foundation |
| apps/api | Express TypeScript, health/readiness, safe errors/logging/validation/security, fail-closed interfaces |
| packages/database | model-free Prisma connectivity; no migration or seed |
| packages/types, validation | role, actor, scope, API DTO and Zod contracts |
| packages/ui, config | reusable UI primitives/tokens and strict TS |
| datasets/v1.5/seed | verified 506 rows / 12 catalog tables, not loaded |
| datasets/quarantine | review-only; never operational imports |
| docs/architecture, docs/f02 | frozen baseline archives and proposals |
| legacy/v2 | exact original V2 source/lockfile; excluded from new workspace |
| tests, scripts, .github/workflows | unit, integration, browser, DB/preservation tests and CI |

No ORM db push, production deployment, registration or external portal integration. Actual live D1/R2 exports were not provided or migrated. Original revision and all 133 tracked files remain recoverable. See docs/f04/SETUP.md, MIGRATION_PRESERVATION.md, SECURITY.md, COMPLETION.md.

## Commands

- npm run test:baseline — archive/seed/legacy integrity.
- npm run build / typecheck / lint / format:check — quality.
- npm test — unit and real local Express HTTP tests (injected DB probe).
- npm run test:db — actual Prisma SELECT 1, no writes.
- npm run test:e2e — built Next.js + Express + real database when configured.
- npm run test:legacy — original V2 regression checks via TSX.
- npm audit / npm audit --omit=dev — vulnerability snapshot.
- docker compose config --quiet — Compose validation, with local password set.

F05 full database implementation, F06 seed release, F07 authentication/RBAC require separate approval. See docs/f04/ARCHITECTURE_DECISIONS.md for scope reconciliation.

## F05 database development
The frozen F03 86-table model now has version-controlled PostgreSQL migrations. For a disposable migration-owner database, set DATABASE_URL and run `npm run migrate:deploy --workspace @clearcampus/database` and `npm run migrate:status --workspace @clearcampus/database`. Run `npm run test:database` against a local/CI PostgreSQL administrator to create and automatically remove an isolated database. No operational seed import. See [F05 schema compliance](docs/f05/SCHEMA_COMPLIANCE.md) and [operations](docs/f05/OPERATIONS.md).

### F06 academic master data
See [catalog operations and recovery](docs/f06/OPERATIONS.md). Run `npm run catalog:seed -- dry-run` for frozen v1.5 validation; stage and publish require separate approved operator credentials. `npm run test:catalog` runs isolated PostgreSQL validation. No institution is activated by a seed.

### F07 authentication (development branch, not production-ready)
See [F07 setup](docs/f07/SETUP.md) and [resumable checkpoint](docs/f07/CHECKPOINT.md).
