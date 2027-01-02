# Academic seed integration — frozen v1.5 baseline

Authoritative ClearCampus_Phase1_Research_Package_v1.5.zip and ClearCampus_Verified_Seed_v1.5.zip; exact SHA256 and counts in validation/baseline-revalidation.json. F03 revalidated manifest/hash/identity/FKs and seed/archive parity, not new public research. Only strict verified projection populates catalog; not operational completeness or current enrollment.
| Strict table | rows |
|---|---:|
| data_sources | 65 |
| states | 2 |
| districts | 3 |
| universities | 8 |
| college_groups | 13 |
| colleges | 27 |
| college_affiliations | 14 |
| institution_relationships | 16 |
| courses | 20 |
| specializations | 96 |
| departments | 27 |
| college_programs | 215 |
| Total | 506 |

Program facts are dated source observations, not 215 currently offered courses. 143 program records lack strict department ID (126 deliberately nulled by safe projection; 17 originally null). 73 unspecified term system. Do not infer department, semester/year, duration, intake or authority. Source IDs, authority linkage, observation date/status, intake basis/provenance retained; blank remains NULL. Three institutions have multiple authorities on strict rows: use exact college+authority+program, never one affiliation for all courses. Directory-only candidates not selectable. No real student, faculty, batch, section, attendance or marks seed.

| Review lane | rows |
|---|---:|
| Review-only program observations | 724 |
| Review-only institutions | 53 |
| Research gaps | 151 |
| Open conflicts | 13 |
| Unknown statuses | 8 |
| Total review entries | 949 |

Original directory/historical/unverified/conflicting records preserved in v1.5 archive; review items have source identity, reason/type, raw JSON/evidence. Counts not unique institutions. Historical facts display with explicit date only, excluded from active selection by default.

## Proposed import
1. Authorized importer provides immutable archive+manifest; verify hashes, version, UTF-8/schema/nulls, UUID/unique and scope. Stage isolated first. Record release version and archive hash as draft, source counts/audit.
2. Transaction in FK topological order, preserve stable IDs. Same release+hash exact no-op; same version different hash abort. Duplicate ID differing canonical row reject, changed observation new reviewed version with supersession, never destructive overwrite. Snapshot raw rows into release records; strict projection hidden until approved; review queue separate.
3. Reconcile counts, per-row canonical hashes, PK/FK/nulls. Independent reviewer approves/publishes atomically, records event; preserve previous release. Failure rollback, restore previous approved pointer/release non-destructively. Production import separate permission.
4. College activation verifies representative, authority and membership. College admin confirms department, duration, term system, curriculum, session/admission batch, year/term/section; coordinator manually proposes subjects/faculties and HOD/CA confirms/publishes. Actual student/staff enrollment separately verified. Unknowns block affected operational offering. Review promotion creates new evidence/release; no rewriting old.
5. Label date/intake basis; do not confuse intake with enrollment. Historical/quarantined records restricted to relevant review staff.

Actual disposable PG validation inserted 506 strict rows and checked parity, 949 review entries, FK and synthetic workflows. Direct staged inserts/constraints tested, not implemented release workflow or production import. Original v1.5 archive and registry unmodified. Reproduce with validation/prepare_seed.py and validate_database.mjs.
