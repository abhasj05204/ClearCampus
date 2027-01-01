# ClearCampus F02 — user workflows and state transitions
This is target behavior, not implemented functionality. Confirmation by institution governs policy. All workflows audit changes and enforce 04. Failure states display actionable error and preserve last committed state; no optimistic success before commit.

## W01 — Platform and institution onboarding
Super Admin signs in via securely provisioned identity → views catalog release and quarantine → selects verified authority → institution/program relationship and current evidence → requests registrar proof → independent reviewer approves institution operational activation → grants University Admin or College Admin with scope/effective dates → invite via verified identity → accepter completes profile → role permission tested → active. 
If institution/program not strict seed: request review with official source, no enrollment/operational choice until evidence/approval. Historical records searchable separately by authorized researchers, not active option. Authority admin can propose corrections; cannot accept itself as unrestricted platform admin. Revoke grant on departure, expire sessions. Audit actor and authority/college ID. Institution activation and identity verification are distinct.

## W02 — Academic selection and context
```mermaid
flowchart TD
 A[Verified session and acting role] --> B[Select university or degree authority]
 B --> C[Eligible affiliated or constituent institution]
 C --> D[Confirmed offering or course and branch]
 D --> E[Confirmed department]
 E --> F[Academic session and admission cohort]
 F --> G[Study year]
 G --> H[Semester or annual term]
 H --> I[Section]
 I --> J[Published subjects and assigned faculty]
 J --> K[Authorized feature or own record]
```
Server fetches dependencies via parent IDs, scope, active session, evidence status. Selecting a parent resets downstream context; preserve authorized choices in URL/session, revalidate on each request. If no official department yet, display pending institution confirmation; user may navigate discovery but cannot create guessed mapping. If person has only one enrolled context preselect with ability to choose other legitimate historical terms. Example synthetic: authority → Acropolis identity if applicable to verified offering → B.Tech AIML → academic session 2026–27, admission 2025, year 2, semester 3, section 1 → 5 institution-entered subjects with faculty. Do NOT interpret example as actual Acropolis current course/faculty roster. Yearly course follows confirmed annual calendar, no forced semesters. Students cannot gain privileges through selector. Forbidden link displays no record, not other tenants. 

## W03 — Academic structure & promotion
College Admin confirms legal college scope, course offering, term system/duration, department. HOD drafts academic session dates, admission batch/cohort, year progression, term dates, section names and capacity planning. Validate chronological bounds, duplicate natural keys, program offering and enrollment consistency. Publish via authorized approver. Coordinator previews roster import (CSV with quoted values, normalization, row-level errors and duplicates); College Admin confirms identity/invite and enrollment. Students/faculty see published scope.
Promotion: select source cohort/term, target next year/term, preview eligible students and repeats/transfers → approve target → create new enrollment and close effective period where appropriate, keep source history. Withdrawal/transfer records reason, date and reviewer; no delete. Electives create subject-level enrollments and preserve effective dates. Concurrent duplicate promotion rejected idempotently. Inactive accounts never implicitly deleted from historical records; disallow new submissions/marks outside applicable period except approved correction. 
Records: institution, offering, department, academic session, cohort, year, term, section, membership, enrollment.

## W04 — One-time coordinator input (subject–faculty mapping)
Coordinator enters assigned section and term, clicks setup → add each subject code/title and verified curriculum reference if available (institution-entered if not; evidence label) → choose mandatory/elective and approved assessment/attendance applicability → select staff from active same-college authorized faculty, multiple permitted with roles and effective dates → validate duplicate code, dates, department/subject roster → save draft in database → submit for HOD/delegated admin review. Reviewer returns with reason or publishes immutable version. E.g. five subjects and five teachers; no fixed ten-subject capacity. Each faculty sees own assigned offerings immediately after publication, student sees own published subjects and faculty. Coordinator can copy previous term as draft only; must reconfirm. Faculty replacement creates dated assignment, original approvals preserved. Unmapped subject prevents publish/readiness where required; incomplete draft stays invisible to student. If no requirements, record explicit faculty acknowledgement. Freeze or version mapping after exam case/signoff; formal correction only. 

## W05 — Student experience
Student authenticates → sees eligible context(s) only → selects semester/year/section → landing dashboard shows attendance completeness/rate, published marks, subject staff, tasks and deadline, submission attempt statuses, clearance checklist and forwarding status → opens own assignment → submits accepted-format file → receives scan/review status → responds to returned feedback with new attempt → views accepted work/signoffs → sees eligibility explanation (e.g. missing attendance, incomplete work, below threshold, awaiting approval) → receives notice when approve/forward → downloads approved own form → may raise correction/appeal. Student may not self-update official academic fields, marks or attendance. Missing data shown as missing, not 0. 
Faculty contact/profile only authorized display name and institution contact info. No peer records.

## W06 — Attendance and period closure
Faculty selects assigned subject offering and valid lesson/month → roster as-of date → enter held and attended integers or session records, distinguish explicit zero-held/exempt vs missing → validate totals, no duplicates, no editing unassigned students → submit with revision → calculate weighted percentage, completeness per required periods, policy threshold. Coordinator sees missing months, low attendance and progress by applicable roster, follows up. Attendance-admin/HOD delegated authority previews completeness and locks for exam cycle. If incomplete, reject with missing entries. 
Policy parity test: 6/8=75 qualifies only with complete months, all signoffs and closed attendance; 7499/10000 fails; 0/0 aggregate fails; 0/0 month may be explicit no lessons if permitted. Correct after lock: faculty requests with before/after and reason, reviewer approves/rejects; new version, recompute pending cases. Approved cases retain snapshot; correction uses superseding process. 
States: OPEN → REVIEW/COMPLETE → LOCKED; LOCKED → CORRECTION_REQUESTED → approved correction/version → LOCKED; denied correction returns unchanged. Relevant audit and notification event.

## W07 — Marks lifecycle
HOD drafts assessment scheme for subject/term with max/weight/scale and publication rules → College Admin or delegated reviewer confirms → faculty creates assessment and selects applicable roster → enters draft score or absent/exempt/missing state → validate decimal precision, score range and complete components → submit review → HOD/delegate publishes → students see own result only. Coordinator sees completeness and published scoped metrics. Faculty sees own subject marks and authorized student profile; no cross-subject bulk listing. Correction request opens new version after reviewer approves; old mark and who/why retained. Marks don't gate clearance unless rule explicitly configured. Do not compute unapproved CGPA or imply official exam grade. 
States: DRAFT → IN_REVIEW → RETURNED/DRAFT or PUBLISHED → CORRECTION_PENDING → SUPERSEDED/new PUBLISHED.

## W08 — Coursework, submissions and reviews
Faculty selects subject, drafts assignment/practical/document/physical requirement and actual deadline/timezone, mandatory flag, extension policy → publish → in-app notification to eligible roster. Upload staged with validated size/type/checksum → scan → clean object finalized, file reference captured transactionally; blocked scan stays quarantined; do not expose object key directly. Physical task instead faculty verifies receipt/evidence and records accepted. Student submits own attempt; server assesses window and eligibility. Faculty views exact attempt, accepts or returns with feedback. Returned eligible resubmission creates attempt n+1, never overwrites n. Late submission only per configured extension/returned policy; dates validated as calendar dates (not regex alone). Optional work excluded from required-completion gate. 
Task states DRAFT → PUBLISHED → CLOSED/CANCELLED (versioned); attempt states STAGED → SCANNING → REJECTED_FILE or SUBMITTED → IN_REVIEW → ACCEPTED or RETURNED → new attempt. Review actor/date/version. If already signed, modification requires controlled reopen. Object write failure leaves no valid submission; DB commit failure triggers orphan cleanup; notification failure retry independently. 

## W09 — Clearance and exam forwarding
College Admin sets exam cycle (authority/college/program/term, exam type, window, policy version, approval delegation); coordinator reviews student eligibility. Faculty opens assigned offering → sees accepted compulsory tasks and policy → explicitly issues subject signoff with stable actor ID/date (cannot self-sign as student, no unassigned teacher). Subject signoffs independent, not final approval. System computes readiness from current eligible enrollment, required subject list, attendance completeness + locked + threshold, accepted mandatory tasks, signoffs, optional mark gates, unresolved exceptions. Student and coordinator see reason codes. Coordinator selects one or eligible bulk (per policy cap) → review snapshot → approve idempotently; denied case remains blocked, no partial silent acceptance. 
```mermaid
flowchart LR
 P[Pending requirements] --> A[Attendance complete and locked]
 A --> B[All required subject signoffs]
 B --> R[Ready per rule version]
 R --> Q[Coordinator / forms approver]
 Q --> AP[Approved snapshot]
 AP --> M[Manual official forwarding]
 M --> F[Forwarded with reference/receipt]
 Q --> X[Blocked / correction requested]
 X --> P
 AP --> S[Controlled supersession]
 F --> S
```
Readiness reasons can coexist, not rigid chronological dependency: faculty signoff can happen before attendance lock. Forwarding is outside the app via university process, then authorized coordinator logs reference, receipt/date, actor; authority response may be recorded only with evidence. University portal credentials not collected. Print form unique ID/version. No automatic forwarding or university acceptance claim. Duplicate approvals/forward attempts must return existing record or conflict; no second case. If exception allowed, independent authorized reviewer records reason/evidence/expiry, recalculates; if not, escalate human registrar. Post-approval correction generates superseding snapshot, never rewrites historical form.

## W10 — Notifications, analytics and support
Commit domain action + event/outbox → background worker delivers in-app and optional verified email (minimal detail), dedupes per event/recipient/channel, retries transient failures, records dead-letter and supports retry; user read/unread/toggle appropriate nonessential preferences. Critical security and deadline alerts policy-defined. 
Reports: student own rate/mark/clearance, faculty own offering aggregates and assigned roster, coordinator class progress, HOD department comparison, College Admin institution, University Admin linked program aggregates, Super Admin non-PII platform health. Filters authority/college/academic session/cohort/year/term/section/subject; report numerator, denominator, missing, freshness & rule version; suppress small cohort exposure. Export request authorized, bounded, audited, CSV injection safeguards, expiry. 
Support/correction: user submits issue linked to authorized record → assigned reviewer verifies → reason/evidence → approve or deny → versioned mutation, audit and notification. No support actor bypass except approved time-limited break-glass. 

## W11 — Negative and end-to-end acceptance scenarios
- Student A selects Student B record/download/marks URL: deny, no metadata. Faculty assigned S1 requests S2: deny. Coordinator class 1 sends request against class 2: deny. University A queries B's offering in joint institution: deny. Expired role/session and unverified institution: deny.
- With 5 verified/manual subjects, only 4 signoffs → blocked; all 5, valid attendance lock and policy → ready. Below threshold despite all work → blocked. Missing month not counted as zero. Inactive enrollment not part of current roster; old marks retained.
- Duplicate subject and enrollment, invalid annual term, impossible date, invalid assessment, inflated attendance, spoofed file type, oversized or malicious file → clear validation/deny, no valid mutation. Concurrent approval and correction → transaction prevents obsolete approval.
- Returned attempt history, teacher reassignment, promotion and repeat term retain prior facts; audit includes actor/version/reason. Forward before approval denied, after approval manual receipt recorded; resending same idempotency key does not duplicate.
- No 724 review-only program or unresolved institution appears in active catalog. All users see actual approved context; no fake syllabus/teachers. Search no records → explicit empty state. 
- Responsive keyboard/student and staff/admin UAT, report export scope, notification retries and backups verified in later phases.
