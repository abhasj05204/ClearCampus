BEGIN;

CREATE TABLE attendance_policies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  program_id uuid NOT NULL,
  revision integer NOT NULL,
  threshold_pct numeric(5,2) NOT NULL,
  zero_held_rule text NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  effective_from date NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_attendance_policies_1 UNIQUE (tenant_id, program_id, revision),
  CONSTRAINT uq_attendance_policies_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_attendance_policies_3 UNIQUE (tenant_id, id, program_id),
  CONSTRAINT ck_attendance_policies_1 CHECK (threshold_pct >= 0 AND threshold_pct <= 100),
  CONSTRAINT ck_attendance_policies_2 CHECK (zero_held_rule IN ('INCOMPLETE','EXPLICIT_EXEMPT')),
  CONSTRAINT ck_attendance_policies_3 CHECK (state IN ('DRAFT','PUBLISHED','RETIRED')),
  CONSTRAINT ck_attendance_policies_4 CHECK (state='DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by))
);

CREATE TABLE attendance_registers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  policy_id uuid NOT NULL,
  mode text NOT NULL,
  state text NOT NULL,
  closed_by uuid,
  closed_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_attendance_registers_1 UNIQUE (tenant_id, subject_offering_id),
  CONSTRAINT uq_attendance_registers_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_attendance_registers_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_attendance_registers_1 CHECK (mode IN ('MONTHLY','SESSION')),
  CONSTRAINT ck_attendance_registers_2 CHECK (state IN ('OPEN','CLOSED')),
  CONSTRAINT ck_attendance_registers_3 CHECK (state='OPEN' OR (closed_by IS NOT NULL AND closed_at IS NOT NULL)),
  CONSTRAINT ck_attendance_registers_4 CHECK (version >= 1)
);

CREATE TABLE attendance_periods (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  register_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  planned_held integer NOT NULL,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_attendance_periods_1 UNIQUE (tenant_id, register_id, starts_at),
  CONSTRAINT uq_attendance_periods_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_attendance_periods_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_attendance_periods_1 CHECK (ends_at > starts_at),
  CONSTRAINT ck_attendance_periods_2 CHECK (planned_held >= 0),
  CONSTRAINT ck_attendance_periods_3 CHECK (state IN ('PLANNED','RECORDED','CANCELLED'))
);

CREATE TABLE attendance_entries (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  period_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  subject_enrollment_id uuid NOT NULL,
  revision integer NOT NULL,
  attended integer,
  held integer,
  record_state text NOT NULL,
  decision text NOT NULL,
  recorded_by uuid NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  correction_id uuid,
  PRIMARY KEY (id),
  CONSTRAINT uq_attendance_entries_1 UNIQUE (tenant_id, period_id, subject_enrollment_id, revision),
  CONSTRAINT uq_attendance_entries_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_attendance_entries_1 CHECK (revision >= 1),
  CONSTRAINT ck_attendance_entries_2 CHECK (record_state IN ('RECORDED','EXCUSED','MISSING')),
  CONSTRAINT ck_attendance_entries_3 CHECK (decision IN ('ACCEPTED','PROPOSED','REJECTED')),
  CONSTRAINT ck_attendance_entries_4 CHECK ((record_state='RECORDED' AND attended IS NOT NULL AND held IS NOT NULL AND attended>=0 AND held>=attended) OR (record_state IN ('EXCUSED','MISSING') AND attended IS NULL AND held IS NULL))
);

COMMIT;
