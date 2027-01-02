# ClearCampus F07 — resumable checkpoint
**Status: IN PROGRESS. Do not merge or start F08.**
Baseline: F06 merged main 082e419d3b1aca7bfc159763aa11ce5c163e50f290af90761cc5205b0e141257, postmerge CI success 53266408034. Work branch phase/f07-auth-security; draft PR #4.

## Implemented in current branch
- Private credential/session/action/MFA/recovery/rate-limit/audit schema, identity role isolation, opaque token and scrypt primitives.
- Controlled two-operator bootstrap using approved 7 roles, 134 permission codes and 413 role-permission records.
- Login, logout/all, session listing/revocation, email verification and reset/change, invitation claim, MFA enroll/login/recovery, reauthentication APIs; strict input and origin checks, CSRF and secure cookies.
- Acting grant checks with no union; two-person grant proposal and approval; membership provisioning and state, role revocation, account lifecycle and scoped user search.
- Subject-offering scoped resource service; authenticated catalog stage/review/publication; verified onboarding with independent approval, platform audit reads; legacy F06 staging and catalog readers preserved.
- Auth screens and protected account page, same-origin API proxy and nonce CSP.
- CI runs F07 native PG test suite and browser integration.

## Actual evidence so far
- F07 native PostgreSQL test suite: 69 checks PASS (after fixing bootstrap UUID/text PostgreSQL cast). Includes independent role delegation, denied self approval, cross-college invitation rejection, invitation claim/replay, secure session, CSRF, MFA, recovery, reset and audit protections. Includes real authenticated catalog staging/publication (506 rows), independent institutional onboarding, and audit access.
- F05 regression: 78 checks PASS; migration replay, Prisma schema diff no difference. F06 regression: 46 checks PASS, 506 verified rows unchanged and quarantined data isolated.
- Latest completed foundation CI-equivalent local execution: production build, typecheck, lint, format and 39 Vitest tests PASS including auth proxy and onboarding implementation; lint and format checks rerun after staging integration. Rerun at exact final commit.
- Recovered embedded Chromium from F04 after system wrapper failed. Real browser PASS for mobile login, password visibility, API proxy, session listing, logout, protected route, nonce CSP, and recovery request. V2 regression PASS.
- Current daily checkpoint evidence: /tmp/f07-browser4.log, /tmp/f07-regression.log, /tmp/f07-ci5.log, /tmp/f07-legacy.log. Logs are disposable; summarized evidence above and tests committed.

## Next work — no repetition
1. Verify GitHub PR head and CI and fix actual failures. Push any unpushed local commits; compare source trees exactly. Local remote checkpoint (when available): ../f07-remote-checkpoint.json.
2. Complete catalog review positive tests, scope-specific audit access, API contract reconciliation, error mapping and scope boundaries. Expand end-to-end role/permission and actual subject-offering scope scenarios, multiple active grants, concurrent operations, expiration and account lifecycle.
3. Complete UI reauthentication, password change, administrative invitation/grant lifecycle, security settings, accessible dark/light themes, context labels and distinct session/suspension states. Existing real browser smoke passes; comprehensive flows still pending.
4. Finish password recovery/email delivery and enumeration analysis, action-token concurrency and reauth tests, deployment proxy and rate cleanup strategy, audit retention, security assessment and performance measurements; run all required regression/CI tests and backup/restore.
5. Update OpenAPI, requirements trace, threat model and completion report; provide final package only after actual acceptance criteria satisfied. Keep draft until reviewed.

Resume instruction: Continue F07 from this checkpoint and actual git/CI state, complete all outstanding tasks in substantial batches. Do not repeat validated work, deploy, seed real students, merge unreviewed code or start F08. Preserve all F01–F06 artifacts.
