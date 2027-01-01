# ClearCampus F02 — seven-role permission design
**Proposed policy** for F03 design and later implementation. This is not present-day V2 behavior. Existing root/Admin/Coordinator/Faculty/Student correspond broadly to platform/college/class/teacher/student; university admin and HOD absent. No grant by user selection.

Legend: C=create, R=read, U=update, A=approve/publish, X=execute/record, V=view aggregates only, D=deny, P=propose/request. Rights always depend on active effective-dated role, exact scope, policy and lifecycle; no universal administrator access to private academic content. A/R below includes only relevant fields. Owner can delegate specific rights; high-risk actions require independent approval. Multiple roles require explicit acting role, not uncontrolled union.

| Permission / scope | Super Admin | University Admin | College Admin | HOD | Class Coordinator | Faculty | Student |
|---|---|---|---|---|---|---|---|
| Discover verified public catalog | R | R | R | R | R | R | R |
| Manage catalog evidence/release | C/U/A (separate reviewer) | P/R own authority | P/R own institution | P confirm department | P correction | P correction | P correction |
| Activate institution / grant University Admin | A platform | P own registrar | P | D | D | D | D |
| Grant College Admin | A verified scope | P/A if formally delegated | D grant own tier | D | D | D | D |
| Grant HOD, coordinator, faculty / invite student | exceptional support only | D | C/U/A institution | P department | P class roster role | D | D |
| Configure institutional academic calendar, policies | platform defaults only | P/A authority policy if authorized | C/U/A college policy | P/R dept | R class | R assigned | R applicable |
| Create department/program/cohort/session/section | D ordinary ops | P/R linked offerings | C/U/A college | C/P department | P assigned term | R assigned | R enrolled |
| Establish/promote/withdraw enrollments | D routine | V authority | C/U/A institution | P/R dept | P/X delegated class roster | R applicable roster | R own/P correction |
| Draft section subjects/teachers | D routine | V | C/U/A | C/U/A dept | C/U assigned class | R assigned/P correction | R published |
| Publish subject–faculty mappings | D routine | V | A college | A dept (not own proposal without independent approval) | P to HOD/admin | R published | R published own |
| Attendance entry/correction draft | D routine | V | X delegated correction | P/A correction dept | P review; X only explicit permission or assigned teacher role | C/U assigned offering | R own/P correction |
| Close/reopen attendance | D | V | A authorized attendance | A delegated department | P verify completeness | P correction | R lock state |
| Define assessment scheme | D | R/P authority | A institution | C/P/A delegated department | R class | P/R subject | R published policy |
| Enter marks | D | V published aggregate | D routine, correction approval | P/A review, no silent overwrite | R published scoped (draft progress only) | C/U assigned draft | R own published |
| Publish/revise marks | D | V | A delegated policy | A department | P follow-up | P submit review; publish only explicitly delegated with separation | R own published |
| Publish coursework | D | V | R progress | R progress | R class progress | C/U/A assigned | R own published |
| Upload/review submission files | D routine | D | D routine; restricted case-specific review | D except delegated dispute | R statuses, no routine file | R/review assigned | C/R own |
| Accept/return/verify physical | D | D | D routine | P adjudicate | D unless acting faculty | X assigned | R own |
| Issue subject clearance | D | D | D ordinary | P correction | D unless assigned faculty acting role | X assigned | R own |
| Review exam readiness | V platform | V linked program | R institution | R dept | R assigned class | R assigned subject | R own |
| Approve exam case / bulk | D ordinary | V | A authorized forms | P/delegated A if policy permits | A assigned class | D | D |
| Request/approve exception | platform break-glass only | P/A if specific policy | A authorized independent reviewer | P/A delegated dept | P | P | P own |
| Mark manually forwarded + receipt | D | R aggregate/ref as authorized | X delegated forms | R status | X assigned | R assigned status | R own |
| Reports / exports | V platform non-PII | V linked offering aggregates | R/X approved scope | R/X dept | R/X class | R/X assigned subject | R/X own |
| Notifications/preferences | R own | R own | R own | R own | R own | R own | R own |
| Read audit | R platform/security metadata | R authority-scoped changes, not files | R authorized institution | R dept events | R class own relevant transitions | R assigned changes | R own case history |
| Change own profile / request correction | U basic | U basic | U basic | U basic | U basic | U basic | U basic; verified academic details via request |
| Cross-tenant personal records | D unless formal, time-limited audited break-glass | D | D | D | D | D | D |

## Enforcement rules
1. API resolves actor via verified server identity; selects explicit role grant and validates scope (authority → program relationship → institution → department → cohort/section → offering → applicable enrollment). Mismatched parent IDs denied even if each ID separately exists. Site-wide permissions not inherited by college group.
2. University admins see aggregates only for their authority's verified effective offerings, not all programs of a multi-affiliated college. Self-awarding university and constituent campus follow their verified relationship. Registrar-level PII only as a separately approved future permission, not default.
3. HOD sees own department. Coordinator sees assigned class/cohort/term; can manually draft subjects and respective faculty, not create subjects for another section or modify teacher records. Faculty see assigned offerings and applicable roster; students see only own academic record and published subjects/teachers. Co-teachers effective dates and role changes audited.
4. Identity and contact details minimized for all roles; no hidden client fields, no unlimited CSV. Privileged support break-glass time-bound, reason and reviewer, monitored; scope revocation immediate and epoch/session refreshed. No self-approval of sensitive grant/exception; delegated permissions have expiry.
5. Test matrix: for each row, allowed own-scope operation and denied wrong scope; unauthenticated, expired, revoked; forged context; student A requests B; faculty subject A requests B; coordinator class A changes B; HOD dept A changes B; college A queries B; University A queries B-authority program at same college; admin lacking module cannot list sensitive objects; attachment/export/direct API and background jobs enforce same rules. Use synthetic data and assert field-level redaction as well as status codes.
