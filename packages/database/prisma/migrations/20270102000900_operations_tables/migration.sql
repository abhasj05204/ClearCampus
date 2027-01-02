BEGIN;

CREATE TABLE tenant_config_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  revision integer NOT NULL,
  state text NOT NULL,
  config jsonb NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_tenant_config_versions_1 UNIQUE (tenant_id, revision),
  CONSTRAINT uq_tenant_config_versions_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_tenant_config_versions_1 CHECK (state IN ('DRAFT','ACTIVE','RETIRED')),
  CONSTRAINT ck_tenant_config_versions_2 CHECK (state='DRAFT' OR (approved_by IS NOT NULL AND approved_by<>created_by))
);

CREATE TABLE import_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  state text NOT NULL,
  source_file_id uuid NOT NULL,
  approved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_import_jobs_1 UNIQUE (tenant_id, id),
  CONSTRAINT ck_import_jobs_1 CHECK (state IN ('STAGED','VALIDATED','REJECTED','COMMITTED')),
  CONSTRAINT ck_import_jobs_2 CHECK (version >= 1)
);

CREATE TABLE import_rows (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  job_id uuid NOT NULL,
  row_number integer NOT NULL,
  payload jsonb NOT NULL,
  validation_errors jsonb NOT NULL,
  state text NOT NULL,
  result_member_id uuid,
  PRIMARY KEY (id),
  CONSTRAINT uq_import_rows_1 UNIQUE (tenant_id, job_id, row_number),
  CONSTRAINT uq_import_rows_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_import_rows_1 CHECK (state IN ('PENDING','VALID','INVALID','COMMITTED'))
);

CREATE TABLE audit_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  grant_id uuid NOT NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  request_id text NOT NULL,
  before_patch jsonb,
  after_patch jsonb,
  reason text,
  result text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_audit_events_1 UNIQUE (tenant_id, id)
);

CREATE TABLE idempotency_keys (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  grant_id uuid NOT NULL,
  route text NOT NULL,
  key text NOT NULL,
  request_hash text NOT NULL,
  response_status integer NOT NULL,
  result_ref text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_idempotency_keys_1 UNIQUE (tenant_id, actor_id, grant_id, route, key),
  CONSTRAINT uq_idempotency_keys_2 UNIQUE (tenant_id, id)
);

CREATE TABLE outbox_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  event_type text NOT NULL,
  aggregate_id uuid NOT NULL,
  aggregate_version integer NOT NULL,
  payload jsonb NOT NULL,
  state text NOT NULL,
  attempt_count integer NOT NULL DEFAULT 0,
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_outbox_events_1 UNIQUE (tenant_id, event_type, aggregate_id, aggregate_version),
  CONSTRAINT uq_outbox_events_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_outbox_events_1 CHECK (attempt_count>=0),
  CONSTRAINT ck_outbox_events_2 CHECK (state IN ('PENDING','LEASED','SENT','DEAD'))
);

CREATE TABLE notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  recipient_member_id uuid NOT NULL,
  event_id uuid NOT NULL,
  template_key text NOT NULL,
  resource_ref text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_notifications_1 UNIQUE (tenant_id, recipient_member_id, event_id, template_key),
  CONSTRAINT uq_notifications_2 UNIQUE (tenant_id, id)
);

CREATE TABLE notification_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  recipient_member_id uuid NOT NULL,
  channel text NOT NULL,
  event_type text NOT NULL,
  enabled boolean NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_notification_preferences_1 UNIQUE (tenant_id, recipient_member_id, channel, event_type),
  CONSTRAINT uq_notification_preferences_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_notification_preferences_1 CHECK (channel IN ('IN_APP','EMAIL'))
);

CREATE TABLE notification_deliveries (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  notification_id uuid NOT NULL,
  channel text NOT NULL,
  attempt_no integer NOT NULL,
  state text NOT NULL,
  provider_ref text,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_notification_deliveries_1 UNIQUE (tenant_id, notification_id, channel, attempt_no),
  CONSTRAINT uq_notification_deliveries_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_notification_deliveries_1 CHECK (attempt_no>=1),
  CONSTRAINT ck_notification_deliveries_2 CHECK (channel IN ('IN_APP','EMAIL')),
  CONSTRAINT ck_notification_deliveries_3 CHECK (state IN ('SENT','FAILED','SUPPRESSED'))
);

CREATE TABLE export_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  grant_id uuid NOT NULL,
  report_kind text NOT NULL,
  scope_filter jsonb NOT NULL,
  state text NOT NULL,
  file_id uuid,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_export_jobs_1 UNIQUE (tenant_id, id),
  CONSTRAINT ck_export_jobs_1 CHECK (state IN ('QUEUED','RUNNING','READY','FAILED','EXPIRED'))
);

COMMIT;
