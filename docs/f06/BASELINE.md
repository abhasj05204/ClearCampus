# F06 baseline
F05 PR #2 merged at 2c77e7d9cb3d6dcec4d5b10df6c238de71216367b946859497c117aa9c14a92e.
The local source tree is c73fd28f08dbd31da417a908852ccb11c9f2b841b81efd3d64f38e0df302249c (identical to merged main). Post-merge workflow 53264073657, job 164949426356: success, including migrations, security scenarios, backup/restore, legacy, audits, browser and Compose.
Frozen baseline hashes: docs/f04/baseline.json, docs/f04/dataset-file-hashes.json. F03 design and F02 requirements remain unchanged. No research rerun. 506 strict rows, 12 tables; 949 quarantine entries. No production database access; no institution activation. F06 adds governance and query utilities without adding tables or columns.

Physical quarantine reconciliation: the frozen conflict file has 18 rows, including five resolved/historical conflicts and 13 open conflicts. Preserve all 954 physical entries (949 outstanding + five historical); never promote either set. The research package and both dataset formats are preserved byte-for-byte.
