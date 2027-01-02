BEGIN;

CREATE TABLE catalog_releases (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  version text NOT NULL,
  archive_sha256 text NOT NULL,
  seed_sha256 text NOT NULL,
  manifest jsonb NOT NULL,
  approved_at timestamptz,
  approved_by uuid,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_catalog_releases_1 UNIQUE (version),
  CONSTRAINT ck_catalog_releases_1 CHECK (state IN ('STAGED','APPROVED','RETIRED'))
);

CREATE TABLE catalog_release_records (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  release_id uuid NOT NULL,
  source_table text NOT NULL,
  source_key text NOT NULL,
  payload jsonb NOT NULL,
  row_sha256 text NOT NULL,
  disposition text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_catalog_release_records_1 UNIQUE (release_id, source_table, source_key),
  CONSTRAINT ck_catalog_release_records_1 CHECK (disposition IN ('STRICT','HISTORICAL','REVIEW'))
);

CREATE TABLE catalog_review_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  release_id uuid NOT NULL,
  category text NOT NULL,
  source_key text NOT NULL,
  reason text NOT NULL,
  payload jsonb NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_catalog_review_items_1 UNIQUE (release_id, category, source_key),
  CONSTRAINT ck_catalog_review_items_1 CHECK (state IN ('OPEN','IN_REVIEW','RESOLVED','REJECTED')),
  CONSTRAINT ck_catalog_review_items_2 CHECK (version >= 1)
);

CREATE TABLE catalog_review_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  decision text NOT NULL,
  evidence_uri text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
);

COMMIT;
