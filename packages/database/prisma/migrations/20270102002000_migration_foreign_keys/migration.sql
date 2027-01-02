BEGIN;

ALTER TABLE migration_crosswalk ADD CONSTRAINT fk_migration_crosswalk_1 FOREIGN KEY (run_id) REFERENCES migration_runs (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
