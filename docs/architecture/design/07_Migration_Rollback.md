# V2 migration and rollback proposal

F02 preserved V2 Cloudflare Worker/D1/R2 source and tested existing workflows. No live database, bucket or hosted IdP export supplied. Crosswalk design, NOT a performed migration. Reuse compatible UI/domain behavior, not trusted headers, first-user owner, missing FK and global revision.

| V2 logical table | Target | Rules |
|---|---|---|
| owner | users, identities, grants/bootstrap | verify issuer and separate approval; never auto-root |
| colleges | colleges/tenants/activation | exact evidence and ownership; ambiguous quarantine |
| classes | offering, cohort, session, term, section | confirmed dates/IDs/curriculum; no free-text guesses |
| people | members, identities, profiles | verify relink/invite; never assume global email key |
| roster | student/section/subject enrollment | preserve source; unknown effective date archive/review |
| subjects | subjects, curriculum subjects, offerings | confirmed term/source ID |
| staff | teaching assignments/mapping versions | verified period; missing dates review |
| work | coursework tasks/requirements | preserve instructions/due/physical; no invented date |
| answers | submission attempts/reviews/files | observed attempt only, no fabricated overwritten attempts |
| attendance | register/period/revisions | preserve monthly held/attended/policy; no fake session counts |
| signoffs | subject decisions/snapshots | preserve actual status/actor/date, quarantine gaps; no new approval |
| forms | clearance case/approval/forward | historical receipt; missing reference not invented |
| events | audit/legacy archive | original actor text/row; unknown actor tagged legacy |
| clearance_records (demo) | isolated demo archive | never production enrollment |

Validate exact legacy export column names from F02 frozen source before migration. Ambiguous historical state/orphan retains raw row, reason and crosswalk status; no lost row. R2 objects and content hashes preserved, scan before attach, missing/different object report. Encrypted restricted legacy exports; never real PII in test.

## Gates
- F04 isolated dev foundation; supported patched versions, reviewed SQL/Prisma migration. Preserve existing tested flows.
- Later rehearsal with explicit authorization: consistent read-only D1 export, R2 manifest/objects, IdP mapping and watermark. Hash/count backup, preserve app commit/config minus plaintext secrets, schema and forwarding snapshots. Restore isolated legacy first.
- Dry run deterministic source-system/table/ID crosswalk, immutable raw staging, canonical row hash, dependency map, quarantine. Reconcile source = imported + quarantine + archived-only by unique source row plus object checksums/bytes and role/academic totals. Replay existing weighted attendance/clearance fixtures; get owner/institution approval.
- Cutover only explicit go-ahead: freeze legacy writes, snapshot/delta to watermark, verified backups, staging UAT, atomic routing/config, smoke/monitor. Legacy read-only for agreed window. No unapproved dual write, no portal automation.
- Rollback trigger auth/tenant leak, reconciliation mismatch, incorrect marks/clearance, failed critical workflow or SLO. Stop new writes, restore previous routing/read-only legacy and verified backup if needed. Preserve post-cutover events in encrypted journal, reconcile approved delta to legacy before resuming writes (human review non-equivalent states). If unsafe, maintenance/fix-forward not destructive downgrade. Record incident and preserve original/target archives.
- Rehearse database+object restore and rollback against RPO <=24h/RTO <=4h; measured results and institution signoff before pilot. No actual migration, backup/restore or cutover tested F03.
