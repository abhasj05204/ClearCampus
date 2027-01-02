BEGIN;

CREATE TABLE migration_runs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  source_hash text NOT NULL,
  state text NOT NULL,
  counts jsonb NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  PRIMARY KEY (id)
);

CREATE TABLE migration_crosswalk (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  legacy_table text NOT NULL,
  legacy_key text NOT NULL,
  target_table text,
  target_id uuid,
  state text NOT NULL,
  row_hash text NOT NULL,
  reason text,
  PRIMARY KEY (id),
  CONSTRAINT uq_migration_crosswalk_1 UNIQUE (run_id, legacy_table, legacy_key),
  CONSTRAINT ck_migration_crosswalk_1 CHECK (state IN ('MAPPED','QUARANTINED','ARCHIVED')),
  CONSTRAINT ck_migration_crosswalk_2 CHECK (state<>'MAPPED' OR (target_table IS NOT NULL AND target_id IS NOT NULL))
);

COMMIT;
