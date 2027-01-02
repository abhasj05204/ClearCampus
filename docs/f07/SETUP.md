# F07 development checkpoint — not production-ready

## Local identity configuration
1. Install the locked dependencies and build packages and API. Apply migrations with the existing migration owner, never the API login.
2. Provision a distinct LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS account, granting only cc_identity_runtime. Do not add tenant/catalog roles to that login. The application checks connection attributes after SET LOCAL ROLE.
3. Set IDENTITY_DATABASE_URL, AUTH_MFA_KEY (32 random bytes encoded as 64 hex characters), AUTH_MAIL_ENDPOINT (HTTPS relay), AUTH_MAIL_KEY. Set exact ALLOWED_ORIGINS. No real credentials in source. Without identity configuration auth routes return 503.
4. Before first login, two independent verified platform operators must explicitly approve initialization. Use migration owner connection in a separate shell; set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_REVIEWER_EMAIL, distinct strong passwords, BOOTSTRAP_CONFIRM=two-operators-verified and run node scripts/auth-bootstrap.mjs. Bootstrap refuses any existing super-admin history. Immediately remove bootstrap secrets from shell, and enroll each operator's MFA before privileged actions. This is a trusted offline ceremony; no public first-user registration.
5. Start API and Next app; navigate to /auth/login. Invitation acceptance creates verified identity only, not operational college access. An independent scoped grant approval is required. Auth proxy uses CC_API_ORIGIN and only whitelisted methods/paths. Browser receives HttpOnly opaque cookie, not token JSON.
6. Run npm run ci, npm run test:auth, npm run test:database, npm run test:catalog, npm run test:legacy. For browser fixture, set F07_BROWSER=1 and install Playwright Chromium; test:auth starts a real disposable PostgreSQL+API+Next instance. No test data may enter production.

## Security bounds
- Four new migrations add six private auth tables, narrowly provision membership, add authenticated catalog wrappers, and record audit scope. F03 public 86-table architecture remains intact.
- Production requires TLS, exact origin, secure cookies, verified mail relay, key custody, monitoring and a retention/cleanup job. Rotate MFA key only through a reviewed encryption migration; losing it requires operator-approved recovery. Scrypt CPU/memory parameters need production capacity testing.
- Proxy trust remains disabled by default. Shared PostgreSQL limiter is effective across instances, but behind the same-origin API proxy it sees the proxy source IP; configure a verified trusted proxy strategy prior to deployment. Never blindly trust arbitrary forwarding headers.
- Private auth schema is intentionally outside public Prisma model. Backup/restore must include both schemas; never drop auth_private in a production rollback. Roll forward or restore a verified complete snapshot with a maintenance window, preserving credential and audit history.
- Catalog offline F06 staging CLI remains controlled via distinct owner-provisioned credentials. Application review/publication wrappers verify authenticated MFA/session/grant and refuse arbitrary actor IDs. Authenticated staging and activation workflow still require work.
- No claim of legal compliance or production security certification. Keep data minimal and obtain institutional privacy/retention review.
