# ClearCampus F03 — Low-Level Design (LLD)
Design proposal. Canonical schema/model.json generates proposed_schema.sql, schema.prisma and field dictionary/ERDs. domain_constraints.sql adds cross-row guards, security.sql runtime roles/RLS; openapi.json + API_MATRIX.md are contract. Full field dictionary and diagrams under schema/ and diagrams/.

## Normalization and academic relationships
86 tables, 758 columns, 246 FK constraints, 145 unique, 169 CHECK, 165 non-unique indexes and 4 partial uniques; 55 tenant RLS tables. PK/unique backing indexes excluded from non-unique count. FK RESTRICT update/delete. UUID stable keys plus unique natural keys, tenant_id and necessary parent IDs repeated only to enforce equality via composite FKs. 3NF: principal vs membership/roles, catalog vs operational offering, cohort enrollment vs term/section vs subject enrollment, task content vs attempt/review, policy vs immutable decision. JSON only evidence/proposal, outbox payload, minimal audit delta, decision snapshot/config/report filter. No comma-separated roles or faculty. Version = optimistic resource revision, revision = immutable data version. UTC timestamptz, civil dates for academic periods, Asia/Kolkata pilot (different timezones require updating attendance SQL guard and retest). Decimals for marks/threshold, exact ratio. Never replace unknown with 0/default.
1. Verified authority→affiliated/constituent/self-awarding institution→current verified college_programs observation (program course+branch+authority+source). Catalog group is not access boundary. Confirmed program_offerings references exact observation (tenant_id=college_id) and academic department. Actual duration/system/current institutional evidence required; no assumption from course default. Only activated institution enrolls. 
2. Academic session is calendar boundaries; cohort=admission batch plus program, persists through promotion. cohort_terms binds cohort/program/session/curriculum, study year and ordinal term. Guard verifies semester 3→year 2; annual 2→year 2; date within session and term count. Confirmed pilot supports two terms per year (SEMESTER), one annually (YEARLY); accelerated, trimesters/credit-based other paths need reviewed extension, must not force known type. sections unique within cohort_term.
3. Curriculum version per confirmed program, local subjects stable code, curriculum_subjects per term. Coordinator enters code/title/type/mandatory/credits if confirmed and faculty via manual mapping proposals; HOD/delegated CA independently confirms curriculum subject (create/revise approved curriculum first if absent). Mapping holds draft/submitted/review/published/superseded state. On publish actual subject_offerings + dated teaching_assignments + applicable subject_enrollments created. Exactly one published map for section. 5 or more subjects (batch cap 100; pagination). Faculty/student see published relevant mappings only.
4. Student profile→enrollments→section_enrollments→subject_enrollments, effective dates and elective applicability. Composite FKs enforce cohort and section consistency; current partial uniques plus transaction interval checks. Promote to next term (new section assignment, old ends_on), repeat different session, transfer new program enrollment with previous link; no rewrite. Withdrawal and late admission assessed as of record date, not login activity.
5. Active FACULTY grant + faculty profile + dated teaching assignment required; coordinator section grant; HOD department ancestor; CA institution and module; UA exact authority aggregate only; student own enrollment. Grants are not subject/roster enrollment.

## Transaction design
Verify secure session and selected active role grant; check explicit action permission and resource parent chain before query. Open scoped transaction with parameterized SELECT set_config('app.tenant_id', authorizedTenant, true); not supplied by browser. Re-read epoch/grant on sensitive operations, avoid untrusted SQL. Lock target root (order tenant→program→section→offering→enrollment→case, sorted UUID for bulk), compare version or last revision, reject 409 stale. Validate business rules, add audit/outbox transactionally. Idempotency key unique tenant+actor+grant+route+key, request hash canonical path/body, same result reference on retry; mismatch conflict. Re-authorize before safe response regeneration; do not cache sensitive response. Bounded deadlock/serialization retry; no global revision. Actual 20 concurrent connections test F04/F08, F03 only sequential compare-and-swap.

| Domain | State transition | Detailed rules/services |
|---|---|---|
| Catalog | STAGED→APPROVED→RETIRED | separate reviewer; strict verified manifest, lineage; review not selectable; release projection transaction |
| Identity | issued invitation→verified claim→reviewed grant→active/expired/revoked | token hashes/stable issuer+subject, active membership/epoch/MFA; reviewer separation; no first user admin |
| Tenant | PENDING→ACTIVE/SUSPENDED | governance_request proof, second reviewer; same ID as catalog college; no auto invite |
| Academic | offering DRAFT→ACTIVE→RETIRED | evidence + authority dates, reviewed plan; suspend new enrollment without erasing history |
| Mapping | DRAFT→SUBMITTED→REJECTED or PUBLISHED→SUPERSEDED | lock section/version; validate proposal list and faculty dates, curriculum term trigger; independent reviewer; materialize subject offering and enrollment; publish audit |
| Teacher change | PENDING→APPROVED/REJECTED | reviewer, dated end previous/add new, non-overlapping primary coverage, old signoff actor preserved |
| Enrollment | create/assign→promote/repeat/withdraw/transfer | preview expected version/target; lock enrollment; no overlapping dates, validate target program; previous enrollment chain, roster as of lesson date |
| Attendance | OPEN→CLOSED→controlled OPEN | month/session mode exclusive; planned periods, recorded count, MISSING vs zero vs EXCUSED; latest accepted revisions; completeness and closure reviewer; correction creates version and recalc |
| Marks | scheme DRAFT→PUBLISHED, mark DRAFT→PUBLISHED revisions | max guard; weights total 100 at publication; absent/missing/exempt distinct; faculty draft, HOD/admin separate publish; student latest published only |
| Task | DRAFT→PUBLISHED→RETIRED, immutable versions | instructions/due dates & mandatory; late extension/resubmission; prohibit new mandatory work after signoff without correction |
| File | STAGED→SCANNING→CLEAN/REJECTED→DELETED | size/MIME/content signature/scan/hash verified; private intent, only CLEAN attaches; remove unreferenced stage with retention |
| Attempt | attempt n→n+1, review ACCEPTED/RETURNED/REJECTED | exact task version and subject enrollment; student own upload or faculty physical receipt; immutable history; review exact active attempt |
| Clearance | cycle DRAFT→OPEN→CLOSED, case OPEN/BLOCKED/READY→APPROVED→FORWARDED; REOPENED | server computes, exact policy snapshot, assigned signoff, separate exception, unique manual forwarding, no silent overwrite |
| Correction | PENDING→APPROVED/REJECTED | typed exactly one target; independent review; append accepted revision or superseding snapshot; keep history |
| Outbox | PENDING→LEASED→SENT/DEAD | transactional event/version dedupe, lease SKIP LOCKED, backoff and retry, recipient/scope recheck |
| Export | QUEUED→RUNNING→READY/FAILED/EXPIRED | frozen filters, recheck grant at work/download, bounded CSV sanitization, expire private object |

### Mapping amendment rule
After academic activity, never replace or delete published offerings for mere teacher change: approve teacher_change_requests, close old interval, append prospective assignment. Mandatory subject/curriculum changes require independently reviewed future plan and correction of affected cases. Replacement map must explicitly carry/retire previous offerings, preserve old attempts/marks/attendance and freeze case requirement set. MVP intentionally disallows replacing published mappings after activity until safe amendment crosswalk is implemented/tested; teacher replacements and future term drafts supported. No double counted attendance. Do not rewrite historical grade.

### Readiness algorithm
Lock case & inputs, confirm cycle/published matching policy and applicable enrollment as of cycle (not current section). Snapshot applicable unique required subject enrollment and dates. For each required offering, expected periods × eligible enrollment interval, latest ACCEPTED per period/student; missing/cancelled/exempt distinct. Require closed applicable registers, approved completeness. Sum attended/held across all relevant subjects; use exact attended*100 >= threshold_pct*held, no rounded percentage; held 0 never divide/qualify under parity rule. 15/20 = 75%, 10/20 = 50%; explicit zero/excused only policy approved, no silent missing. Partial month held excludes dates outside enrollment. 
If marks required, latest published components, valid max scores, required completeness, weight scheme and threshold; absent/exempt policy explicit. Otherwise no marks gate. All mandatory applicable task versions accepted on exact reviewed attempts (physical receipt separately); optional ignored. Faculty signoff actor authorized dated assignment and current latest SIGNED per required subject, mandatory tasks verified. A pending correction blocks. Exception only if versioned policy approves gate-specific independent waiver with evidence, record IDs. 
Snapshot carries policy ID/threshold, required IDs, attendance revisions/counts, marks revision/score, task versions/attempt/review/signoff IDs, exceptions, computed metrics and input versions, hash canonical output + actor/grant/time. READY computed not set by user. Approval reevaluates under lock and version, creates unique doc reference and immutable APPROVED decision, audit/outbox; bulk max100 atomic ordered all-or-none. Manual forwarding only current approved decision, unique decision reference, receipt optional by policy; no portal claim if missing. Reopened or corrected case appends new/superseding decision, old history/document preserved and marked superseded.

## Integrity division: SQL vs services
DB: required/null, PK/unique, scoped FK/check, date ordering, 4 partial unique, role scope shape, distinct reviewer fields, max marks, year/term boundaries, matching curriculum term, CLEAN file links, attendance count/interval guard, current approved forwarding, RLS and append-only runtime grants.
Service transaction obligations: verify catalog release and activation/affiliation; published plan/version gating; resource authorization (including as-of, faculty and child IDs); historical overlap/primary coverage; roster completeness and attendance cadence/month vs session; correct denominator/exemption/closure; approved scheme weight total; exact mark publication lifecycle; file intent/scan authenticity/cleanup and task ownership, deadline, attempts, signoff; correct policy and readied approval snapshot, correction/audit/notification; governance proposal and reviewer; aggregate suppression; normalized codes/input sizes. These are not claimed implemented in F03. F04/F05–F09 implement unit/transaction/negative tests before enabling endpoints. Direct privileged maintenance SQL bypasses service controls, never exposed to normal users.

## Example scoped queries (conceptual; add all entitlement/date checks)
Authority→institution:
    SELECT c.id,c.official_name,count(*) AS observations
    FROM college_programs p JOIN colleges c ON c.id=p.college_id
    WHERE p.university_id=$1 AND p.academic_session=$2
      AND p.verification_status='VERIFIED' AND p.program_status='OFFERED_CATALOG'
    GROUP BY c.id,c.official_name ORDER BY c.official_name,c.id LIMIT $3;

Confirmed offering and department:
    SELECT po.id,po.program_code,p.university_id,co.code,sp.name,d.name
    FROM program_offerings po JOIN college_programs p
      ON p.id=po.catalog_program_id AND p.college_id=po.tenant_id
    JOIN courses co ON co.id=p.course_id LEFT JOIN specializations sp ON sp.id=p.specialization_id
    JOIN academic_departments d ON d.id=po.department_id AND d.tenant_id=po.tenant_id
    WHERE po.tenant_id=$1 AND p.university_id=$2 AND po.state='ACTIVE'
      AND po.effective_from<=$3 AND (po.effective_to IS NULL OR po.effective_to >=$3)
    ORDER BY po.program_code,po.id LIMIT $4;

Student subject selection (student_id derived from identity):
    SELECT se.id,ct.year_no,ct.term_no,s.code,so.id,sub.title
    FROM enrollments e JOIN section_enrollments se ON se.enrollment_id=e.id AND se.tenant_id=e.tenant_id
    JOIN sections s ON s.id=se.section_id AND s.tenant_id=se.tenant_id
    JOIN cohort_terms ct ON ct.id=s.cohort_term_id AND ct.tenant_id=s.tenant_id
    JOIN subject_enrollments x ON x.section_enrollment_id=se.id AND x.tenant_id=se.tenant_id
    JOIN subject_offerings so ON so.id=x.subject_offering_id AND so.tenant_id=x.tenant_id
    JOIN mapping_versions mv ON mv.id=so.mapping_id AND mv.tenant_id=so.tenant_id
    JOIN curriculum_subjects cs ON cs.id=so.curriculum_subject_id AND cs.tenant_id=so.tenant_id
    JOIN subjects sub ON sub.id=cs.subject_id AND sub.tenant_id=cs.tenant_id
    WHERE e.tenant_id=$1 AND e.student_id=$2 AND ct.id=$3 AND mv.state='PUBLISHED'
      AND x.starts_on <=$4 AND (x.ends_on IS NULL OR x.ends_on >=$4)
    ORDER BY sub.code,so.id LIMIT $5;

Faculty roster:
    SELECT x.id,se.enrollment_id FROM teaching_assignments a
    JOIN subject_enrollments x ON x.subject_offering_id=a.subject_offering_id AND x.tenant_id=a.tenant_id
    JOIN section_enrollments se ON se.id=x.section_enrollment_id AND se.tenant_id=x.tenant_id
    WHERE a.tenant_id=$1 AND a.faculty_id=$2 AND a.subject_offering_id=$3
      AND a.starts_on <=$4 AND (a.ends_on IS NULL OR a.ends_on >=$4)
      AND x.starts_on <=$4 AND (x.ends_on IS NULL OR x.ends_on >=$4)
    ORDER BY x.id LIMIT $5;

Latest accepted attendance:
    SELECT DISTINCT ON (period_id,subject_enrollment_id)
      period_id,subject_enrollment_id,attended,held,record_state,revision
    FROM attendance_entries WHERE tenant_id=$1 AND subject_offering_id=$2 AND decision='ACCEPTED'
    ORDER BY period_id,subject_enrollment_id,revision DESC;

Latest published marks (authorize exact subject enrollment first):
    SELECT DISTINCT ON (assessment_id,subject_enrollment_id)
      assessment_id,score,mark_state,revision FROM mark_entries
    WHERE tenant_id=$1 AND subject_enrollment_id=$2 AND publication_state='PUBLISHED'
    ORDER BY assessment_id,subject_enrollment_id,revision DESC;

Parent-dependent fetches clear downstream selections. No N+1: page parent IDs and bounded grouped secondary faculty query. Default 50 max100, opaque cursor HMAC scope/filter/grant/version-bound and stable tuple sort. Bind all values and whitelist order/filter, no unrestricted OFFSET/full dumps. 
