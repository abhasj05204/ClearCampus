BEGIN;

CREATE TABLE academic_departments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  catalog_department_id uuid,
  code text NOT NULL,
  name text NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_academic_departments_1 UNIQUE (tenant_id, code),
  CONSTRAINT uq_academic_departments_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_academic_departments_1 CHECK (state IN ('DRAFT','ACTIVE','RETIRED')),
  CONSTRAINT ck_academic_departments_2 CHECK (version >= 1)
);

CREATE TABLE faculty_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  member_id uuid NOT NULL,
  department_id uuid NOT NULL,
  designation text,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_faculty_profiles_1 UNIQUE (tenant_id, member_id),
  CONSTRAINT uq_faculty_profiles_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_faculty_profiles_1 CHECK (state IN ('ACTIVE','INACTIVE'))
);

CREATE TABLE student_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  member_id uuid NOT NULL,
  registration_code text NOT NULL,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_student_profiles_1 UNIQUE (tenant_id, member_id),
  CONSTRAINT uq_student_profiles_2 UNIQUE (tenant_id, registration_code),
  CONSTRAINT uq_student_profiles_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_student_profiles_1 CHECK (state IN ('ACTIVE','INACTIVE'))
);

CREATE TABLE program_offerings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  catalog_program_id uuid NOT NULL,
  department_id uuid NOT NULL,
  program_code text NOT NULL,
  term_system text NOT NULL,
  duration_years integer NOT NULL,
  term_count integer NOT NULL,
  effective_from date NOT NULL,
  effective_to date,
  evidence_uri text NOT NULL,
  confirmed_by uuid NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_program_offerings_1 UNIQUE (tenant_id, program_code, effective_from),
  CONSTRAINT uq_program_offerings_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_program_offerings_1 CHECK (term_system IN ('SEMESTER','YEARLY')),
  CONSTRAINT ck_program_offerings_2 CHECK (duration_years BETWEEN 1 AND 15),
  CONSTRAINT ck_program_offerings_3 CHECK (term_count = duration_years * CASE WHEN term_system='SEMESTER' THEN 2 ELSE 1 END),
  CONSTRAINT ck_program_offerings_4 CHECK (effective_to IS NULL OR effective_to >= effective_from),
  CONSTRAINT ck_program_offerings_5 CHECK (state IN ('DRAFT','ACTIVE','RETIRED')),
  CONSTRAINT ck_program_offerings_6 CHECK (version >= 1)
);

CREATE TABLE academic_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  label text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_academic_sessions_1 UNIQUE (tenant_id, label),
  CONSTRAINT uq_academic_sessions_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_academic_sessions_1 CHECK (ends_on >= starts_on),
  CONSTRAINT ck_academic_sessions_2 CHECK (state IN ('PLANNED','ACTIVE','CLOSED')),
  CONSTRAINT ck_academic_sessions_3 CHECK (version >= 1)
);

CREATE TABLE cohorts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  program_id uuid NOT NULL,
  admission_session_id uuid NOT NULL,
  code text NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_cohorts_1 UNIQUE (tenant_id, program_id, code),
  CONSTRAINT uq_cohorts_2 UNIQUE (tenant_id, id, program_id),
  CONSTRAINT uq_cohorts_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_cohorts_1 CHECK (state IN ('PLANNED','ACTIVE','COMPLETED')),
  CONSTRAINT ck_cohorts_2 CHECK (version >= 1)
);

CREATE TABLE curriculum_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  program_id uuid NOT NULL,
  version_label text NOT NULL,
  effective_from date NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  approved_by uuid,
  approved_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT uq_curriculum_versions_1 UNIQUE (tenant_id, program_id, version_label),
  CONSTRAINT uq_curriculum_versions_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_curriculum_versions_3 UNIQUE (tenant_id, id, program_id),
  CONSTRAINT ck_curriculum_versions_1 CHECK (state IN ('DRAFT','PUBLISHED','RETIRED')),
  CONSTRAINT ck_curriculum_versions_2 CHECK (state = 'DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by AND approved_at IS NOT NULL))
);

CREATE TABLE subjects (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  department_id uuid,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_subjects_1 UNIQUE (tenant_id, code),
  CONSTRAINT uq_subjects_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_subjects_1 CHECK (state IN ('ACTIVE','RETIRED'))
);

CREATE TABLE curriculum_subjects (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  curriculum_id uuid NOT NULL,
  subject_id uuid NOT NULL,
  term_no integer NOT NULL,
  credits numeric(6,2),
  kind text NOT NULL,
  requirement text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_curriculum_subjects_1 UNIQUE (tenant_id, curriculum_id, term_no, subject_id),
  CONSTRAINT uq_curriculum_subjects_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_curriculum_subjects_1 CHECK (term_no >= 1),
  CONSTRAINT ck_curriculum_subjects_2 CHECK (credits IS NULL OR credits >= 0),
  CONSTRAINT ck_curriculum_subjects_3 CHECK (kind IN ('THEORY','PRACTICAL','PROJECT','OTHER')),
  CONSTRAINT ck_curriculum_subjects_4 CHECK (requirement IN ('MANDATORY','ELECTIVE','OPTIONAL'))
);

CREATE TABLE cohort_terms (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cohort_id uuid NOT NULL,
  program_id uuid NOT NULL,
  session_id uuid NOT NULL,
  curriculum_id uuid NOT NULL,
  year_no integer NOT NULL,
  term_no integer NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_cohort_terms_1 UNIQUE (tenant_id, cohort_id, session_id, term_no),
  CONSTRAINT uq_cohort_terms_2 UNIQUE (tenant_id, id, cohort_id),
  CONSTRAINT uq_cohort_terms_3 UNIQUE (tenant_id, id, program_id),
  CONSTRAINT uq_cohort_terms_4 UNIQUE (tenant_id, id),
  CONSTRAINT ck_cohort_terms_1 CHECK (year_no >= 1 AND term_no >= 1),
  CONSTRAINT ck_cohort_terms_2 CHECK (ends_on >= starts_on),
  CONSTRAINT ck_cohort_terms_3 CHECK (state IN ('PLANNED','ACTIVE','CLOSED')),
  CONSTRAINT ck_cohort_terms_4 CHECK (version >= 1)
);

CREATE TABLE sections (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  cohort_term_id uuid NOT NULL,
  cohort_id uuid NOT NULL,
  code text NOT NULL,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_sections_1 UNIQUE (tenant_id, cohort_term_id, code),
  CONSTRAINT uq_sections_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_sections_3 UNIQUE (tenant_id, id, cohort_id, cohort_term_id),
  CONSTRAINT ck_sections_1 CHECK (state IN ('PLANNED','ACTIVE','CLOSED')),
  CONSTRAINT ck_sections_2 CHECK (version >= 1)
);

CREATE TABLE enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  student_id uuid NOT NULL,
  cohort_id uuid NOT NULL,
  admitted_on date NOT NULL,
  ended_on date,
  state text NOT NULL,
  previous_enrollment_id uuid,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_enrollments_1 UNIQUE (tenant_id, id),
  CONSTRAINT uq_enrollments_2 UNIQUE (tenant_id, id, cohort_id),
  CONSTRAINT ck_enrollments_1 CHECK (ended_on IS NULL OR ended_on >= admitted_on),
  CONSTRAINT ck_enrollments_2 CHECK (state IN ('ACTIVE','WITHDRAWN','TRANSFERRED','COMPLETED')),
  CONSTRAINT ck_enrollments_3 CHECK (version >= 1)
);

CREATE TABLE section_enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  section_id uuid NOT NULL,
  cohort_id uuid NOT NULL,
  cohort_term_id uuid NOT NULL,
  starts_on date NOT NULL,
  ends_on date,
  state text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_section_enrollments_1 UNIQUE (tenant_id, enrollment_id, section_id, starts_on),
  CONSTRAINT uq_section_enrollments_2 UNIQUE (tenant_id, id, section_id),
  CONSTRAINT uq_section_enrollments_3 UNIQUE (tenant_id, id, cohort_term_id),
  CONSTRAINT uq_section_enrollments_4 UNIQUE (tenant_id, id),
  CONSTRAINT ck_section_enrollments_1 CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CONSTRAINT ck_section_enrollments_2 CHECK (state IN ('ACTIVE','ENDED','WITHDRAWN')),
  CONSTRAINT ck_section_enrollments_3 CHECK (version >= 1)
);

CREATE TABLE mapping_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  section_id uuid NOT NULL,
  revision integer NOT NULL,
  state text NOT NULL,
  created_by uuid NOT NULL,
  submitted_at timestamptz,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_reason text,
  published_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_mapping_versions_1 UNIQUE (tenant_id, section_id, revision),
  CONSTRAINT uq_mapping_versions_2 UNIQUE (tenant_id, id, section_id),
  CONSTRAINT uq_mapping_versions_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_mapping_versions_1 CHECK (revision >= 1),
  CONSTRAINT ck_mapping_versions_2 CHECK (state IN ('DRAFT','SUBMITTED','REJECTED','PUBLISHED','SUPERSEDED')),
  CONSTRAINT ck_mapping_versions_3 CHECK (reviewed_by IS NULL OR reviewed_by <> created_by),
  CONSTRAINT ck_mapping_versions_4 CHECK (state NOT IN ('PUBLISHED','SUPERSEDED') OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL AND published_at IS NOT NULL)),
  CONSTRAINT ck_mapping_versions_5 CHECK (version >= 1)
);

CREATE TABLE subject_offerings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  section_id uuid NOT NULL,
  mapping_id uuid NOT NULL,
  curriculum_subject_id uuid NOT NULL,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_subject_offerings_1 UNIQUE (tenant_id, mapping_id, curriculum_subject_id),
  CONSTRAINT uq_subject_offerings_2 UNIQUE (tenant_id, id),
  CONSTRAINT uq_subject_offerings_3 UNIQUE (tenant_id, id, section_id),
  CONSTRAINT ck_subject_offerings_1 CHECK (state IN ('DRAFT','ACTIVE','RETIRED'))
);

CREATE TABLE teaching_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  faculty_id uuid NOT NULL,
  assignment_kind text NOT NULL,
  starts_on date NOT NULL,
  ends_on date,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_teaching_assignments_1 UNIQUE (tenant_id, subject_offering_id, faculty_id, starts_on),
  CONSTRAINT uq_teaching_assignments_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_teaching_assignments_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_teaching_assignments_1 CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CONSTRAINT ck_teaching_assignments_2 CHECK (assignment_kind IN ('PRIMARY','CO_TEACHER')),
  CONSTRAINT ck_teaching_assignments_3 CHECK (state IN ('PROPOSED','ACTIVE','ENDED'))
);

CREATE TABLE subject_enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  section_enrollment_id uuid NOT NULL,
  section_id uuid NOT NULL,
  starts_on date NOT NULL,
  ends_on date,
  state text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_subject_enrollments_1 UNIQUE (tenant_id, subject_offering_id, section_enrollment_id, starts_on),
  CONSTRAINT uq_subject_enrollments_2 UNIQUE (tenant_id, id, subject_offering_id),
  CONSTRAINT uq_subject_enrollments_3 UNIQUE (tenant_id, id, section_enrollment_id),
  CONSTRAINT uq_subject_enrollments_4 UNIQUE (tenant_id, id),
  CONSTRAINT ck_subject_enrollments_1 CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CONSTRAINT ck_subject_enrollments_2 CHECK (state IN ('ACTIVE','ENDED','WITHDRAWN'))
);

CREATE TABLE mapping_subject_proposals (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  mapping_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  kind text NOT NULL,
  requirement text NOT NULL,
  credits numeric(6,2),
  confirmed_curriculum_subject_id uuid,
  state text NOT NULL,
  review_reason text,
  PRIMARY KEY (id),
  CONSTRAINT uq_mapping_subject_proposals_1 UNIQUE (tenant_id, mapping_id, code),
  CONSTRAINT uq_mapping_subject_proposals_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_mapping_subject_proposals_1 CHECK (kind IN ('THEORY','PRACTICAL','PROJECT','OTHER')),
  CONSTRAINT ck_mapping_subject_proposals_2 CHECK (requirement IN ('MANDATORY','ELECTIVE','OPTIONAL')),
  CONSTRAINT ck_mapping_subject_proposals_3 CHECK (state IN ('PROPOSED','CONFIRMED','REJECTED')),
  CONSTRAINT ck_mapping_subject_proposals_4 CHECK (state<>'CONFIRMED' OR confirmed_curriculum_subject_id IS NOT NULL),
  CONSTRAINT ck_mapping_subject_proposals_5 CHECK (credits IS NULL OR credits>=0)
);

CREATE TABLE mapping_teacher_proposals (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_proposal_id uuid NOT NULL,
  faculty_id uuid NOT NULL,
  assignment_kind text NOT NULL,
  starts_on date NOT NULL,
  ends_on date,
  PRIMARY KEY (id),
  CONSTRAINT uq_mapping_teacher_proposals_1 UNIQUE (tenant_id, subject_proposal_id, faculty_id, starts_on),
  CONSTRAINT uq_mapping_teacher_proposals_2 UNIQUE (tenant_id, id),
  CONSTRAINT ck_mapping_teacher_proposals_1 CHECK (assignment_kind IN ('PRIMARY','CO_TEACHER')),
  CONSTRAINT ck_mapping_teacher_proposals_2 CHECK (ends_on IS NULL OR ends_on>=starts_on)
);

CREATE TABLE teacher_change_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  subject_offering_id uuid NOT NULL,
  faculty_id uuid NOT NULL,
  replaces_assignment_id uuid,
  assignment_kind text NOT NULL,
  starts_on date NOT NULL,
  ends_on date,
  requested_by uuid NOT NULL,
  reviewed_by uuid,
  reason text NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_teacher_change_requests_1 UNIQUE (tenant_id, id),
  CONSTRAINT ck_teacher_change_requests_1 CHECK (assignment_kind IN ('PRIMARY','CO_TEACHER')),
  CONSTRAINT ck_teacher_change_requests_2 CHECK (ends_on IS NULL OR ends_on>=starts_on),
  CONSTRAINT ck_teacher_change_requests_3 CHECK (state IN ('PENDING','APPROVED','REJECTED')),
  CONSTRAINT ck_teacher_change_requests_4 CHECK (reviewed_by IS NULL OR reviewed_by<>requested_by),
  CONSTRAINT ck_teacher_change_requests_5 CHECK (state='PENDING' OR reviewed_by IS NOT NULL),
  CONSTRAINT ck_teacher_change_requests_6 CHECK (version >= 1)
);

COMMIT;
