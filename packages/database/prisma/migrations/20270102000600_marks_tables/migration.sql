BEGIN;

CREATE TABLE assessment_schemes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  revision integer NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  published_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT uq_assessment_schemes_1 UNIQUE (tenant_id, subject_offering_id, revision),
  CONSTRAINT uq_assessment_schemes_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_assessment_schemes_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_assessment_schemes_1 CHECK (state IN ('DRAFT','PUBLISHED','RETIRED')),
  CONSTRAINT ck_assessment_schemes_2 CHECK (state='DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by AND published_at IS NOT NULL))
);

CREATE TABLE assessments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  scheme_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  max_score numeric(8,2) NOT NULL,
  weight_pct numeric(5,2) NOT NULL,
  required boolean NOT NULL DEFAULT true,
  assessment_on date,
  PRIMARY KEY (id),
  CONSTRAINT uq_assessments_1 UNIQUE (tenant_id, scheme_id, code),
  CONSTRAINT uq_assessments_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_assessments_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_assessments_1 CHECK (max_score > 0),
  CONSTRAINT ck_assessments_2 CHECK (weight_pct >= 0 AND weight_pct <= 100)
);

CREATE TABLE mark_entries (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  assessment_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  subject_enrollment_id uuid NOT NULL,
  revision integer NOT NULL,
  score numeric(8,2),
  mark_state text NOT NULL,
  publication_state text NOT NULL,
  recorded_by uuid NOT NULL,
  published_by uuid,
  published_at timestamptz,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  correction_id uuid,
  PRIMARY KEY (id),
  CONSTRAINT uq_mark_entries_1 UNIQUE (tenant_id, assessment_id, subject_enrollment_id, revision),
  CONSTRAINT uq_mark_entries_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_mark_entries_1 CHECK (revision >= 1),
  CONSTRAINT ck_mark_entries_2 CHECK (mark_state IN ('SCORED','ABSENT','EXEMPT','MISSING')),
  CONSTRAINT ck_mark_entries_3 CHECK (publication_state IN ('DRAFT','PUBLISHED')),
  CONSTRAINT ck_mark_entries_4 CHECK ((mark_state='SCORED' AND score IS NOT NULL AND score>=0) OR (mark_state<>'SCORED' AND score IS NULL)),
  CONSTRAINT ck_mark_entries_5 CHECK (publication_state='DRAFT' OR (published_by IS NOT NULL AND published_by<>recorded_by AND published_at IS NOT NULL))
);

COMMIT;
