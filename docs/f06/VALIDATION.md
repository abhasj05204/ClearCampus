# F06 implementation and local validation — 2027-01-02

## Evidence
- F05 PR #2 merged; post-merge CI workflow 53264073657 success. Source-tree equality verified.
- Actual PostgreSQL 17.12 disposable cluster: 46 F06 checks pass. All 506 strict records (12 tables) exactly reconcile field-by-field. 1,503 non-null FK references verified. 954 physical quarantine records, five resolved conflict rows retained. No cross-contamination, no automatic activation. Native concurrent staging/publication, idempotent CSV replay, distinct approved actors, denied raw reads/mutations, optimistic review, keyset pagination, synthetic yearly programme, institution-owned department preservation and rollback pass.
- F05 regression: 78/78 native checks pass; Prisma migrate deploy twice, status and diff pass. Still 86 base tables, 758 columns, 246 FKs, 55 FORCE RLS tables. The original F05 metadata test now excludes views from base-table column count, without relaxing the expected 758 columns.
- Local npm run ci: baseline (including 133 byte-identical V2 legacy files), production builds, TypeScript, ESLint, Prettier and 39/39 Vitest tests pass.
- Query plan report: exact college + authority filter returned six rows in the synthetic increment test. Native underlying query execution 0.064 ms; published view execution 5.235 ms, both warm-cache single-run observations on small disposable data, not production SLAs. Existing indexes ix_college_programs_1, ix_college_programs_2 and uq_catalog_release_records_1 observed.
- PostgreSQL backup/restore and Compose use the CI service; embedded local distribution lacks pg_dump/pg_restore and Docker. CI runs both F05 and F06 backup fingerprints and validates all regressions. Final CI and PR review are required before closure.
- Full Phase 1 archive CRC and SHA-256 validated; manifest/audit counts captured in PROVENANCE.json. No source research repeated; original normalized data and quarantine unchanged.

## Scope and residual ownership
F06 is verified master-data integration only. 724 programme review-only entries, 151 gaps, 13 open conflicts and 8 unknown statuses remain quarantined; five resolved historical conflicts retained too. Missing curriculum, current batches, sections, subject-faculty mappings and onboarding confirmation remain institution-managed. No actual students or faculty are fabricated. Additive snapshots deliberately reject same-ID edits; controlled correction/supersession and authenticated actor binding are future governance/auth work. No production seed run performed.

PR: https://github.com/abhasj05204/ClearCampus/pull/3. Review and CI before merge. F07 not started.
