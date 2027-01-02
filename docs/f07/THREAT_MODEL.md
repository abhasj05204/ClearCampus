# Threat model — development assessment
Trust boundaries: browser → same-origin Next proxy → Express → separate identity/tenant/catalog database roles → PostgreSQL. The migration owner and offline catalog operator are privileged, not exposed to HTTP. Email relay is an external dependency. Assets include academic data, membership and role grants, credentials, private MFA secrets, opaque sessions, recovery tokens, review evidence and immutable audit history.

| Threat | Implemented protection | Remaining verification / deployment condition |
|---|---|---|
| Credential theft and stuffing | salted memory-hard scrypt, generic login denial, shared per-account and IP buckets, MFA | production load and relay timing tests; secure proxy configuration; rate cleanup |
| Session fixation/replay | new random token each login/enrollment/reauth, only digest persisted, expiry, epoch revocation | simultaneous logout/revoke race test, cookie security in HTTPS deployment |
| CSRF/XSS | origin allowlist, session-bound CSRF, HttpOnly SameSite cookies, nonce CSP on auth/account | local browser CSP/hydration smoke passes; full deployed security headers |
| Tenant spoofing and IDOR | verified acting grant, scoped member lookup, tenant RLS and subject relationship service | full synthetic section/faculty/student scenarios and concurrent resource checks |
| Privilege escalation | ceiling, no role union, independent role approval, platform bootstrap offline, no platform self-disable | complete all role and delegation tests; operational break-glass remains fail closed |
| Catalog corruption | existing strict publication guard, independent reviewer, authenticated publication/review wrappers, quarantine isolation | authenticated staging and activation pass; additional governance audit tests |
| Audit alteration | role grants no DELETE or UPDATE, immutable trigger; minimized event metadata | retention policy and restore proof for private schema |
| Secret exposure | private schema access isolation, MFA encryption, no plaintext passwords/session tokens in logs | external mail configuration, deployment secret scan, key rotation procedure |
| Availability and race | bounded input, connection pool, transactional mutations, shared rate buckets | load test, deadlock/serialization retry policy, operational monitoring |
| Privacy | no real educational users in dev/test, conservative scope | institution-specific purpose/retention agreement, authorized export policy, legal review |

No assertion of independent penetration-test certification or legal compliance. Do not release while any critical acceptance check is unverified.
