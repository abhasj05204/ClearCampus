BEGIN;

CREATE TABLE file_assets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  object_key text NOT NULL,
  sha256 text,
  original_name text NOT NULL,
  media_type text,
  size_bytes bigint,
  state text NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  scanned_at timestamptz,
  intent_type text NOT NULL,
  intent_resource_id uuid NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_file_assets_1 UNIQUE (object_key),
  CONSTRAINT uq_file_assets_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_file_assets_1 CHECK (state IN ('STAGED','SCANNING','CLEAN','REJECTED','DELETED')),
  CONSTRAINT ck_file_assets_2 CHECK (size_bytes IS NULL OR size_bytes>=0),
  CONSTRAINT ck_file_assets_3 CHECK (state<>'CLEAN' OR (sha256 IS NOT NULL AND media_type IS NOT NULL AND size_bytes IS NOT NULL AND scanned_at IS NOT NULL)),
  CONSTRAINT ck_file_assets_4 CHECK (intent_type IN ('TASK','SUBMISSION','IMPORT','EXCEPTION','FORWARD_RECEIPT','EXPORT')),
  CONSTRAINT ck_file_assets_5 CHECK (version >= 1)
);

CREATE TABLE tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_tasks_1 UNIQUE (tenant_id, id),
  CONSTRAINT uq_tasks_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT ck_tasks_1 CHECK (state IN ('DRAFT','PUBLISHED','RETIRED')),
  CONSTRAINT ck_tasks_2 CHECK (version >= 1)
);

CREATE TABLE task_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  task_id uuid NOT NULL,
  revision integer NOT NULL,
  title text NOT NULL,
  instructions text NOT NULL,
  required boolean NOT NULL,
  kind text NOT NULL,
  opens_at timestamptz NOT NULL,
  due_at timestamptz NOT NULL,
  allow_resubmission boolean NOT NULL,
  published_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_task_versions_1 UNIQUE (tenant_id, task_id, revision),
  CONSTRAINT uq_task_versions_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_task_versions_3 UNIQUE (tenant_id, id, task_id),
  CONSTRAINT ck_task_versions_1 CHECK (revision >= 1),
  CONSTRAINT ck_task_versions_2 CHECK (due_at > opens_at),
  CONSTRAINT ck_task_versions_3 CHECK (kind IN ('FILE','PHYSICAL'))
);

CREATE TABLE task_files (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  task_version_id uuid NOT NULL,
  file_id uuid NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_task_files_1 UNIQUE (tenant_id, task_version_id, file_id),
  CONSTRAINT uq_task_files_2 UNIQUE (tenant_id, id)
);

CREATE TABLE task_extensions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  task_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  subject_enrollment_id uuid NOT NULL,
  extended_due_at timestamptz NOT NULL,
  reason text NOT NULL,
  approved_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_task_extensions_1 UNIQUE (tenant_id, id)
);

CREATE TABLE submission_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  task_id uuid NOT NULL,
  task_version_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  subject_enrollment_id uuid NOT NULL,
  attempt_no integer NOT NULL,
  submitted_by uuid NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  physical_receipt text,
  PRIMARY KEY (id),
  CONSTRAINT uq_submission_attempts_1 UNIQUE (tenant_id, task_id, subject_enrollment_id, attempt_no),
  CONSTRAINT uq_submission_attempts_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_submission_attempts_1 CHECK (attempt_no >= 1),
  CONSTRAINT ck_submission_attempts_2 CHECK (kind IN ('FILE','PHYSICAL'))
);

CREATE TABLE submission_files (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  attempt_id uuid NOT NULL,
  file_id uuid NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_submission_files_1 UNIQUE (tenant_id, attempt_id, file_id),
  CONSTRAINT uq_submission_files_2 UNIQUE (tenant_id, id)
);

CREATE TABLE submission_reviews (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  attempt_id uuid NOT NULL,
  revision integer NOT NULL,
  reviewed_by uuid NOT NULL,
  decision text NOT NULL,
  feedback text,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_submission_reviews_1 UNIQUE (tenant_id, attempt_id, revision),
  CONSTRAINT uq_submission_reviews_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_submission_reviews_1 CHECK (revision >= 1),
  CONSTRAINT ck_submission_reviews_2 CHECK (decision IN ('ACCEPTED','RETURNED','REJECTED'))
);

COMMIT;
