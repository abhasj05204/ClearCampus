# Development setup

Use Node 24.24.0 and npm 11.21.3 (Node 24 supported range; see .nvmrc). npm ci creates reproducible workspace install; legacy/v2 excluded. All Next/Turbo/Prisma CLI wrappers disable diagnostic telemetry; CI also disables them. NPM registry access required for fresh dependencies; Playwright download only if local Chromium absent.

Copy .env.example to .env; set unique POSTGRES_PASSWORD and port. Docker compose up -d db, wait healthy. Copy API env example, URL-encode password. For native PostgreSQL create a disposable local DB and development login; use its port and credentials. API starts without DB only in development; readiness 503. Production requires a URL; production release is out of scope.

PowerShell: Copy-Item .env.example .env; Copy-Item apps/api/.env.example apps/api/.env; Copy-Item apps/web/.env.example apps/web/.env.local. Edit in VS Code. For DB probe/e2e set $env:DATABASE_URL to local connection string; Unix export DATABASE_URL. Never print or commit it. npm run dev starts apps after compiling shared packages; rebuild shared packages and restart dev processes when editing package code. Web port 3000, API 4000.

API loopback by default; hosting/trusted proxy/CSP/IdP gates later. Strict CORS, 32 KiB request body, local rate limiter, JSON validation, safe errors/request ID. No user role header or mock auth. Only public health/readiness. Frontend proxy uses fixed server environment, not request input. No external fonts.

Seed and review files reference-only. Frozen SQL/Prisma proposals docs/architecture/schema. Do not execute F03 SQL in F04, use db push or mix with model-free connectivity schema in packages/database/prisma. F05 actual schema and constraint migration.

Troubleshooting: verify PostgreSQL listening, correct empty database/user/password, pg_isready, npm run test:db. Port 5433 conflicts? update both envs. API unavailable? inspect health directly/restart. Browser tests require free ports. Docker absent on validation executor; CI checks Compose where supported.
