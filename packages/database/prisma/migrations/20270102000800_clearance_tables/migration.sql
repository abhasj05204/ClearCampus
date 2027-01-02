BEGIN;

CREATE TABLE clearance_policies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  program_id uuid NOT NULL,
  attendance_policy_id uuid NOT NULL,
  revision integer NOT NULL,
  requires_marks boolean NOT NULL,
  min_marks_pct numeric(5,2),
  allow_exceptions boolean NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_clearance_policies_1 UNIQUE (tenant_id, program_id, revision),
  CONSTRAINT uq_clearance_policies_2 UNIQUE (tenant_id, id, program_id),
  CONSTRAINT uq_clearance_policies_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_clearance_policies_1 CHECK (state IN ('DRAFT','PUBLISHED','RETIRED')),
  CONSTRAINT ck_clearance_policies_2 CHECK (state='DRAFT' OR (approved_by IS NOT NULL AND approved_by<>created_by)),
  CONSTRAINT ck_clearance_policies_3 CHECK ((requires_marks AND min_marks_pct BETWEEN 0 AND 100 AND min_marks_pct IS NOT NULL) OR (NOT requires_marks AND min_marks_pct IS NULL))
);

CREATE TABLE exam_cycles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cohort_term_id uuid NOT NULL,
  program_id uuid NOT NULL,
  policy_id uuid NOT NULL,
  label text NOT NULL,
  opens_at timestamptz NOT NULL,
  closes_at timestamptz NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_exam_cycles_1 UNIQUE (tenant_id, cohort_term_id, label),
  CONSTRAINT uq_exam_cycles_2 UNIQUE (tenant_id, id, cohort_term_id),
  CONSTRAINT uq_exam_cycles_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_exam_cycles_1 CHECK (closes_at > opens_at),
  CONSTRAINT ck_exam_cycles_2 CHECK (state IN ('DRAFT','OPEN','CLOSED')),
  CONSTRAINT ck_exam_cycles_3 CHECK (version >= 1)
);

CREATE TABLE exam_cases (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  exam_cycle_id uuid NOT NULL,
  cohort_term_id uuid NOT NULL,
  section_enrollment_id uuid NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_exam_cases_1 UNIQUE (tenant_id, exam_cycle_id, section_enrollment_id),
  CONSTRAINT uq_exam_cases_2 UNIQUE (tenant_id, id, section_enrollment_id),
  CONSTRAINT uq_exam_cases_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_exam_cases_1 CHECK (state IN ('OPEN','BLOCKED','READY','APPROVED','FORWARDED','REOPENED')),
  CONSTRAINT ck_exam_cases_2 CHECK (version >= 1)
);

CREATE TABLE case_requirements (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  case_id uuid NOT NULL,
  section_enrollment_id uuid NOT NULL,
  subject_enrollment_id uuid NOT NULL,
  required boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_case_requirements_1 UNIQUE (tenant_id, case_id, subject_enrollment_id),
  CONSTRAINT uq_case_requirements_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_case_requirements_3 UNIQUE (tenant_id, id, case_id)
);

CREATE TABLE subject_signoffs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  requirement_id uuid NOT NULL,
  revision integer NOT NULL,
  actor_id uuid NOT NULL,
  decision text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_subject_signoffs_1 UNIQUE (tenant_id, requirement_id, revision),
  CONSTRAINT uq_subject_signoffs_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_subject_signoffs_1 CHECK (revision >= 1),
  CONSTRAINT ck_subject_signoffs_2 CHECK (decision IN ('SIGNED','REVOKED'))
);

CREATE TABLE case_exceptions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  case_id uuid NOT NULL,
  requirement_id uuid,
  requested_by uuid NOT NULL,
  reviewed_by uuid,
  state text NOT NULL,
  gate text NOT NULL,
  reason text NOT NULL,
  evidence_file_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_case_exceptions_1 UNIQUE (tenant_id, id),
  CONSTRAINT ck_case_exceptions_1 CHECK (state IN ('PENDING','APPROVED','REJECTED','REVOKED')),
  CONSTRAINT ck_case_exceptions_2 CHECK (gate IN ('ATTENDANCE','MARKS','TASK','OTHER')),
  CONSTRAINT ck_case_exceptions_3 CHECK (reviewed_by IS NULL OR reviewed_by<>requested_by),
  CONSTRAINT ck_case_exceptions_4 CHECK (state NOT IN ('APPROVED','REJECTED') OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_case_exceptions_5 CHECK (version >= 1)
);

CREATE TABLE clearance_decisions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  case_id uuid NOT NULL,
  revision integer NOT NULL,
  decision text NOT NULL,
  actor_id uuid NOT NULL,
  policy_id uuid NOT NULL,
  snapshot jsonb NOT NULL,
  snapshot_hash text NOT NULL,
  reason text,
  document_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_clearance_decisions_1 UNIQUE (tenant_id, case_id, revision),
  CONSTRAINT uq_clearance_decisions_2 UNIQUE (tenant_id, document_ref),
  CONSTRAINT uq_clearance_decisions_3 UNIQUE (tenant_id, id, case_id),
  CONSTRAINT uq_clearance_decisions_4 UNIQUE (tenant_id, id),
  CONSTRAINT ck_clearance_decisions_1 CHECK (revision>=1),
  CONSTRAINT ck_clearance_decisions_2 CHECK (decision IN ('BLOCKED','READY','APPROVED','REOPENED','SUPERSEDED')),
  CONSTRAINT ck_clearance_decisions_3 CHECK (decision<>'APPROVED' OR document_ref IS NOT NULL)
);

CREATE TABLE forwarding_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  case_id uuid NOT NULL,
  decision_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  reference text NOT NULL,
  receipt_file_id uuid,
  forwarded_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_forwarding_events_1 UNIQUE (tenant_id, decision_id),
  CONSTRAINT uq_forwarding_events_2 UNIQUE (tenant_id, id)
);

CREATE TABLE correction_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  attendance_entry_id uuid,
  mark_entry_id uuid,
  case_id uuid,
  member_id uuid,
  requested_by uuid NOT NULL,
  reviewed_by uuid,
  reason text NOT NULL,
  state text NOT NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_correction_requests_1 UNIQUE (tenant_id, id),
  CONSTRAINT ck_correction_requests_1 CHECK (num_nonnulls(attendance_entry_id,mark_entry_id,case_id,member_id)=1),
  CONSTRAINT ck_correction_requests_2 CHECK (state IN ('PENDING','APPROVED','REJECTED')),
  CONSTRAINT ck_correction_requests_3 CHECK (reviewed_by IS NULL OR reviewed_by<>requested_by),
  CONSTRAINT ck_correction_requests_4 CHECK (state='PENDING' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_correction_requests_5 CHECK (version >= 1)
);

COMMIT;
