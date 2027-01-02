# Authentication API delta from F03
All paths under /api/v1/auth. JSON request bodies strict Zod schemas in packages/validation/src/index.ts. Authentication uses HttpOnly cookie, not bearer token. Browser POSTs require exact Origin; authenticated POSTs require X-CSRF-Token returned by login or GET /me; privileged routes require X-Acting-Grant and fresh MFA. No automatic role union. No client-supplied actor ID.

| Method/path | Body/query | Authorization/result |
|---|---|---|
| POST /login | email,password | generic denial or MFA challenge/session cookie |
| POST /mfa/login | challenge,code | one-time challenge, fresh cookie |
| GET /me | none | active session; own identity, granted contexts, CSRF |
| POST /context | grantId | session, CSRF, verified acting grant |
| GET /sessions | none | own active sessions only |
| POST /sessions/revoke | id | own session only |
| POST /logout, /logout-all | empty | revoke session/all epochs |
| POST /forgot-password, /resend-verification | email | generic 202 |
| POST /verify-email | token | consume verification token |
| POST /reset-password | token,password | consume reset token, revoke all |
| POST /change-password | oldPassword,password | current session; active MFA if enrolled |
| POST /mfa/enroll | password | existing session, password verification |
| POST /mfa/confirm | challenge,code | setup, new session, show recovery codes once |
| POST /reauthenticate | password,code | fresh TOTP, session rotation |
| POST /invitations | email,tenantId | scoped college admin with identity.grant |
| POST /invitations/claim | token,name,password | single-use token, no membership granted |
| POST /grants/propose | strict GrantProposal | scoped eligible delegator, ceiling and target |
| POST /grants/review | id,approve,reason | independent reviewer, current proposer checked |
| POST /grants/revoke | id | scoped delegator, platform admin protected |
| POST /memberships/state | userId,tenantId,status | authorized college admin, no privileged self changes |
| POST /accounts/state | userId,disabled | authorized platform admin, no platform admin disable |
| GET /users | q,limit,after | scoped college-admin member search, limited results |
| POST /catalog/review | id,version,state,evidence,reason | authenticated platform reviewer, no arbitrary actor |
| POST /catalog/publish | version,sha256 | authenticated independent platform publisher |
| POST /onboarding/propose | collegeId,authorityId,evidence,reason | published eligible catalog, platform permission |
| POST /onboarding/review | id,approve,reason | independent platform reviewer |
| GET /audit | limit,before | platform audit permission + recent MFA |

Common errors 400 invalid body/query, 401 authentication failed, 403 authorization/CSRF/origin denied, 404 resource not found, 409 governance conflict, 415 content type, 429 throttled, 503 unavailable. Unexpected database errors sanitized 500; map expected SQL constraint conflicts in final pass. F03 paths and full OpenAPI still require reconciliation. All new operations fail closed when identity service unavailable.
