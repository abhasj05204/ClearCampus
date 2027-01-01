# V2 and artifact preservation

Main at F02/F03 baseline 9401dbb9f3f0a36fa53c71e0bf09f807529e735dbb17e511b09ee6b9884d8f69 verified. All 133 tracked files moved byte-for-byte to legacy/v2: original SQL migrations, Cloudflare/D1/R2 adapter code, weighted attendance/clearance logic, tests, lockfile, UI, README and hosting metadata. Independent integrity check compares original Git blobs against relocated files. No V2 source edits, no legacy dependencies in new workspace. npm run test:legacy runs original clearance/workflow tests with TSX loader used in F02.

Preserved original functionality, not equivalent new functionality. Legacy separately runnable per original docs and lock; F02 identified security risks, do not deploy it as new production app. Restore original root by checkout baseline revision in separate directory. No live D1, hosted R2 object snapshot or identity export; no data migration attempted. Later rehearsal/reconciliation/rollback.

Frozen F01 seed ZIP + extracted public verified 506 rows/12 tables; quarantine review files and explicit open counts (724 program, 53 institution, 151 gaps, 13 conflicts, 8 unknown). Original full research ZIP retained in saved files (hash baseline.json). F02 and F03 packages byte-exact with readable key docs. Artifacts only, not imported. No real student data or credentials copied from runtime.
