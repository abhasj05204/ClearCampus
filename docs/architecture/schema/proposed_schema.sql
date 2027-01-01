-- F03 PROPOSAL ONLY. Disposable empty database. No production credentials.

BEGIN;

CREATE TABLE courses (
  id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  degree_level text NOT NULL,
  typical_years integer,
  typical_term_system text NOT NULL,
  remarks text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_courses_1 UNIQUE (code)
);

CREATE TABLE data_sources (
  id uuid NOT NULL,
  url text NOT NULL,
  title text NOT NULL,
  source_type text NOT NULL,
  publication_date date,
  document_session text,
  retrieved_on date NOT NULL,
  official boolean NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_data_sources_1 UNIQUE (url)
);

CREATE TABLE specializations (
  id uuid NOT NULL,
  name text NOT NULL,
  normalized_name text NOT NULL,
  scope text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_specializations_1 UNIQUE (normalized_name)
);

CREATE TABLE states (
  id uuid NOT NULL,
  name text NOT NULL,
  country text NOT NULL,
  state_code text NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE college_groups (
  id uuid NOT NULL,
  name text NOT NULL,
  source_id uuid NOT NULL,
  verification_status text NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE districts (
  id uuid NOT NULL,
  name text NOT NULL,
  state_id uuid NOT NULL,
  PRIMARY KEY (id)
);

CREATE TABLE colleges (
  id uuid NOT NULL,
  key text NOT NULL,
  official_name text NOT NULL,
  short_name text NOT NULL,
  group_id uuid,
  category text NOT NULL,
  ownership text NOT NULL,
  autonomous_status text NOT NULL,
  district_id uuid NOT NULL,
  locality text NOT NULL,
  address text,
  established_year integer,
  official_identifier text,
  website_or_source text NOT NULL,
  status text NOT NULL,
  verification_status text NOT NULL,
  source_id uuid NOT NULL,
  verification_date date NOT NULL,
  remarks text NOT NULL,
  establishment_address_source_id uuid,
  dte_identity_source_id uuid,
  dte_reported_established_year integer,
  dte_reported_institution_type text,
  PRIMARY KEY (id),
  CONSTRAINT uq_colleges_1 UNIQUE (key),
  CONSTRAINT ck_colleges_1 CHECK (verification_status = 'VERIFIED'),
  CONSTRAINT ck_colleges_2 CHECK (status = 'ACTIVE')
);

CREATE TABLE universities (
  id uuid NOT NULL,
  key text NOT NULL,
  official_name text NOT NULL,
  abbreviation text NOT NULL,
  authority_type text NOT NULL,
  degree_awarding_authority boolean NOT NULL,
  district_id uuid NOT NULL,
  city text NOT NULL,
  established_year integer,
  official_website text NOT NULL,
  official_address text,
  ugc_recognition text,
  official_code text,
  status text NOT NULL,
  verification_status text NOT NULL,
  source_id uuid NOT NULL,
  verification_date date NOT NULL,
  remarks text NOT NULL,
  recognition_source_id uuid NOT NULL,
  recognition_notes text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_universities_1 UNIQUE (key),
  CONSTRAINT ck_universities_1 CHECK (verification_status = 'VERIFIED'),
  CONSTRAINT ck_universities_2 CHECK (status = 'ACTIVE' AND degree_awarding_authority)
);

CREATE TABLE college_affiliations (
  id uuid NOT NULL,
  college_id uuid NOT NULL,
  university_id uuid NOT NULL,
  relationship_type text NOT NULL,
  scope text NOT NULL,
  valid_from date,
  valid_to date,
  document_session text,
  verification_status text NOT NULL,
  source_id uuid NOT NULL,
  remarks text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_college_affiliations_1 UNIQUE (id, college_id, university_id),
  CONSTRAINT ck_college_affiliations_1 CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from),
  CONSTRAINT ck_college_affiliations_2 CHECK (verification_status = 'VERIFIED')
);

CREATE TABLE departments (
  id uuid NOT NULL,
  college_id uuid NOT NULL,
  name text NOT NULL,
  department_code text,
  mapping_type text NOT NULL,
  verification_status text NOT NULL,
  source_id uuid NOT NULL,
  remarks text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_departments_1 UNIQUE (id, college_id),
  CONSTRAINT ck_departments_1 CHECK (verification_status = 'VERIFIED')
);

CREATE TABLE institution_relationships (
  id uuid NOT NULL,
  college_id uuid NOT NULL,
  university_id uuid NOT NULL,
  relationship_type text NOT NULL,
  parent_college_id uuid,
  source_id uuid NOT NULL,
  verification_status text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_institution_relationships_1 CHECK (verification_status = 'VERIFIED')
);

CREATE TABLE college_programs (
  id uuid NOT NULL,
  college_id uuid NOT NULL,
  university_id uuid,
  affiliation_id uuid,
  course_id uuid NOT NULL,
  department_id uuid,
  specialization_id uuid,
  source_program_name text NOT NULL,
  academic_session text,
  duration_years integer,
  term_system text NOT NULL,
  published_intake integer,
  intake_basis text,
  program_status text NOT NULL,
  verification_status text NOT NULL,
  source_id uuid NOT NULL,
  verification_date date NOT NULL,
  remarks text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_college_programs_1 UNIQUE (id, college_id),
  CONSTRAINT ck_college_programs_1 CHECK (published_intake IS NULL OR published_intake >= 0),
  CONSTRAINT ck_college_programs_2 CHECK (duration_years IS NULL OR duration_years > 0),
  CONSTRAINT ck_college_programs_3 CHECK (verification_status = 'VERIFIED'),
  CONSTRAINT ck_college_programs_4 CHECK (university_id IS NOT NULL AND academic_session IS NOT NULL AND program_status='OFFERED_CATALOG')
);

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

CREATE TABLE users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  display_name text NOT NULL,
  email text,
  disabled_at timestamptz,
  auth_epoch integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_users_1 CHECK (auth_epoch >= 1)
);

CREATE TABLE identities (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  issuer text NOT NULL,
  subject text NOT NULL,
  email_verified_at timestamptz,
  linked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_identities_1 UNIQUE (issuer, subject)
);

CREATE TABLE sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token_hash text NOT NULL,
  auth_epoch integer NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  mfa_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT uq_sessions_1 UNIQUE (token_hash),
  CONSTRAINT ck_sessions_1 CHECK (expires_at > created_at),
  CONSTRAINT ck_sessions_2 CHECK (auth_epoch >= 1)
);

CREATE TABLE tenants (
  id uuid NOT NULL,
  state text NOT NULL,
  activated_by uuid,
  activated_at timestamptz,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT ck_tenants_1 CHECK (state IN ('PENDING','ACTIVE','SUSPENDED')),
  CONSTRAINT ck_tenants_2 CHECK (state <> 'ACTIVE' OR (activated_by IS NOT NULL AND activated_at IS NOT NULL)),
  CONSTRAINT ck_tenants_3 CHECK (version >= 1)
);

CREATE TABLE members (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  institution_code text NOT NULL,
  status text NOT NULL,
  joined_on date NOT NULL,
  left_on date,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_members_1 UNIQUE (tenant_id, user_id),
  CONSTRAINT uq_members_2 UNIQUE (tenant_id, institution_code),
  CONSTRAINT uq_members_3 UNIQUE (tenant_id, id),
  CONSTRAINT ck_members_1 CHECK (status IN ('INVITED','ACTIVE','SUSPENDED','LEFT')),
  CONSTRAINT ck_members_2 CHECK (left_on IS NULL OR left_on >= joined_on),
  CONSTRAINT ck_members_3 CHECK (version >= 1)
);

CREATE TABLE roles (
  code text NOT NULL,
  label text NOT NULL,
  PRIMARY KEY (code)
);

CREATE TABLE permissions (
  code text NOT NULL,
  description text NOT NULL,
  PRIMARY KEY (code)
);

CREATE TABLE role_permissions (
  role_code text NOT NULL,
  permission_code text NOT NULL,
  PRIMARY KEY (role_code, permission_code)
);

CREATE TABLE role_grants (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role_code text NOT NULL,
  tenant_id uuid,
  university_id uuid,
  department_id uuid,
  section_id uuid,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  revoked_at timestamptz,
  granted_by uuid NOT NULL,
  approved_by uuid NOT NULL,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_role_grants_1 UNIQUE (id, role_code),
  CONSTRAINT ck_role_grants_1 CHECK (ends_at IS NULL OR ends_at > starts_at),
  CONSTRAINT ck_role_grants_2 CHECK (granted_by <> approved_by),
  CONSTRAINT ck_role_grants_3 CHECK ((role_code = 'SUPER_ADMIN' AND tenant_id IS NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code = 'UNIVERSITY_ADMIN' AND tenant_id IS NULL AND university_id IS NOT NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code IN ('COLLEGE_ADMIN','FACULTY','STUDENT') AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code = 'HOD' AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NOT NULL AND section_id IS NULL) OR (role_code = 'COORDINATOR' AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NOT NULL)),
  CONSTRAINT ck_role_grants_4 CHECK (version >= 1)
);

CREATE TABLE grant_permissions (
  grant_id uuid NOT NULL,
  role_code text NOT NULL,
  permission_code text NOT NULL,
  PRIMARY KEY (grant_id, permission_code)
);

CREATE TABLE invitations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  email text NOT NULL,
  token_hash text NOT NULL,
  requested_role text NOT NULL,
  issued_by uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  claimed_by uuid,
  claimed_at timestamptz,
  revoked_at timestamptz,
  PRIMARY KEY (id),
  CONSTRAINT uq_invitations_1 UNIQUE (token_hash)
);

CREATE TABLE break_glass_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  reviewer_id uuid,
  tenant_id uuid NOT NULL,
  reason text NOT NULL,
  resource_ref text NOT NULL,
  expires_at timestamptz NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT ck_break_glass_requests_1 CHECK (reviewer_id IS NULL OR reviewer_id <> requester_id),
  CONSTRAINT ck_break_glass_requests_2 CHECK (state IN ('PENDING','APPROVED','DENIED','REVOKED'))
);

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

CREATE TABLE platform_audit_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL,
  resource_ref text NOT NULL,
  request_id text NOT NULL,
  details jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id)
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

CREATE TABLE governance_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  requested_by uuid NOT NULL,
  reviewed_by uuid,
  target_tenant_id uuid,
  target_university_id uuid,
  proposal jsonb NOT NULL,
  state text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT ck_governance_requests_1 CHECK (kind IN ('ACTIVATE','GRANT')),
  CONSTRAINT ck_governance_requests_2 CHECK (state IN ('PENDING','APPROVED','REJECTED')),
  CONSTRAINT ck_governance_requests_3 CHECK (reviewed_by IS NULL OR reviewed_by<>requested_by),
  CONSTRAINT ck_governance_requests_4 CHECK (state='PENDING' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_governance_requests_5 CHECK (version >= 1)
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

ALTER TABLE college_groups ADD CONSTRAINT fk_college_groups_1 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_college_groups_1 ON college_groups (source_id);

ALTER TABLE districts ADD CONSTRAINT fk_districts_1 FOREIGN KEY (state_id) REFERENCES states (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_districts_1 ON districts (state_id);

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_1 FOREIGN KEY (group_id) REFERENCES college_groups (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_2 FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_3 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_4 FOREIGN KEY (establishment_address_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE colleges ADD CONSTRAINT fk_colleges_5 FOREIGN KEY (dte_identity_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_colleges_1 ON colleges (group_id);

CREATE INDEX ix_colleges_2 ON colleges (district_id);

CREATE INDEX ix_colleges_3 ON colleges (source_id);

CREATE INDEX ix_colleges_4 ON colleges (establishment_address_source_id);

CREATE INDEX ix_colleges_5 ON colleges (dte_identity_source_id);

ALTER TABLE universities ADD CONSTRAINT fk_universities_1 FOREIGN KEY (district_id) REFERENCES districts (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE universities ADD CONSTRAINT fk_universities_2 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE universities ADD CONSTRAINT fk_universities_3 FOREIGN KEY (recognition_source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_universities_1 ON universities (district_id);

CREATE INDEX ix_universities_2 ON universities (source_id);

CREATE INDEX ix_universities_3 ON universities (recognition_source_id);

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_affiliations ADD CONSTRAINT fk_college_affiliations_3 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_college_affiliations_1 ON college_affiliations (college_id);

CREATE INDEX ix_college_affiliations_2 ON college_affiliations (university_id);

CREATE INDEX ix_college_affiliations_3 ON college_affiliations (source_id);

ALTER TABLE departments ADD CONSTRAINT fk_departments_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE departments ADD CONSTRAINT fk_departments_2 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_departments_1 ON departments (college_id);

CREATE INDEX ix_departments_2 ON departments (source_id);

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_3 FOREIGN KEY (parent_college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE institution_relationships ADD CONSTRAINT fk_institution_relationships_4 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_institution_relationships_1 ON institution_relationships (college_id);

CREATE INDEX ix_institution_relationships_2 ON institution_relationships (university_id);

CREATE INDEX ix_institution_relationships_3 ON institution_relationships (parent_college_id);

CREATE INDEX ix_institution_relationships_4 ON institution_relationships (source_id);

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_1 FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_2 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_3 FOREIGN KEY (affiliation_id) REFERENCES college_affiliations (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_4 FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_5 FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_6 FOREIGN KEY (specialization_id) REFERENCES specializations (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_7 FOREIGN KEY (source_id) REFERENCES data_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_8 FOREIGN KEY (affiliation_id, college_id, university_id) REFERENCES college_affiliations (id, college_id, university_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE college_programs ADD CONSTRAINT fk_college_programs_9 FOREIGN KEY (department_id, college_id) REFERENCES departments (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_college_programs_1 ON college_programs (college_id);

CREATE INDEX ix_college_programs_2 ON college_programs (university_id);

CREATE INDEX ix_college_programs_3 ON college_programs (affiliation_id);

CREATE INDEX ix_college_programs_4 ON college_programs (course_id);

CREATE INDEX ix_college_programs_5 ON college_programs (department_id);

CREATE INDEX ix_college_programs_6 ON college_programs (specialization_id);

CREATE INDEX ix_college_programs_7 ON college_programs (source_id);

CREATE INDEX ix_college_programs_8 ON college_programs (affiliation_id, college_id, university_id);

CREATE INDEX ix_college_programs_9 ON college_programs (department_id, college_id);

ALTER TABLE catalog_releases ADD CONSTRAINT fk_catalog_releases_1 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_catalog_releases_1 ON catalog_releases (approved_by);

ALTER TABLE catalog_release_records ADD CONSTRAINT fk_catalog_release_records_1 FOREIGN KEY (release_id) REFERENCES catalog_releases (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_items ADD CONSTRAINT fk_catalog_review_items_1 FOREIGN KEY (release_id) REFERENCES catalog_releases (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_events ADD CONSTRAINT fk_catalog_review_events_1 FOREIGN KEY (item_id) REFERENCES catalog_review_items (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE catalog_review_events ADD CONSTRAINT fk_catalog_review_events_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_catalog_review_events_1 ON catalog_review_events (item_id);

CREATE INDEX ix_catalog_review_events_2 ON catalog_review_events (actor_id);

ALTER TABLE identities ADD CONSTRAINT fk_identities_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_identities_1 ON identities (user_id);

ALTER TABLE sessions ADD CONSTRAINT fk_sessions_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_sessions_1 ON sessions (user_id);

ALTER TABLE tenants ADD CONSTRAINT fk_tenants_1 FOREIGN KEY (id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenants ADD CONSTRAINT fk_tenants_2 FOREIGN KEY (activated_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_tenants_1 ON tenants (activated_by);

ALTER TABLE members ADD CONSTRAINT fk_members_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE members ADD CONSTRAINT fk_members_2 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_members_1 ON members (user_id);

ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_1 FOREIGN KEY (role_code) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_2 FOREIGN KEY (permission_code) REFERENCES permissions (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_role_permissions_1 ON role_permissions (permission_code);

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_2 FOREIGN KEY (granted_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_4 FOREIGN KEY (role_code) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_5 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_6 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_7 FOREIGN KEY (tenant_id, user_id) REFERENCES members (tenant_id, user_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_8 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_9 FOREIGN KEY (tenant_id, section_id) REFERENCES sections (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_role_grants_1 ON role_grants (user_id);

CREATE INDEX ix_role_grants_2 ON role_grants (granted_by);

CREATE INDEX ix_role_grants_3 ON role_grants (approved_by);

CREATE INDEX ix_role_grants_4 ON role_grants (role_code);

CREATE INDEX ix_role_grants_5 ON role_grants (tenant_id);

CREATE INDEX ix_role_grants_6 ON role_grants (university_id);

CREATE INDEX ix_role_grants_7 ON role_grants (tenant_id, user_id);

CREATE INDEX ix_role_grants_8 ON role_grants (tenant_id, department_id);

CREATE INDEX ix_role_grants_9 ON role_grants (tenant_id, section_id);

ALTER TABLE grant_permissions ADD CONSTRAINT fk_grant_permissions_1 FOREIGN KEY (grant_id, role_code) REFERENCES role_grants (id, role_code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE grant_permissions ADD CONSTRAINT fk_grant_permissions_2 FOREIGN KEY (role_code, permission_code) REFERENCES role_permissions (role_code, permission_code) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_grant_permissions_1 ON grant_permissions (grant_id, role_code);

CREATE INDEX ix_grant_permissions_2 ON grant_permissions (role_code, permission_code);

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_2 FOREIGN KEY (requested_role) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_3 FOREIGN KEY (issued_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_4 FOREIGN KEY (claimed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_invitations_1 ON invitations (tenant_id);

CREATE INDEX ix_invitations_2 ON invitations (requested_role);

CREATE INDEX ix_invitations_3 ON invitations (issued_by);

CREATE INDEX ix_invitations_4 ON invitations (claimed_by);

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_1 FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_2 FOREIGN KEY (reviewer_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_3 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_break_glass_requests_1 ON break_glass_requests (requester_id);

CREATE INDEX ix_break_glass_requests_2 ON break_glass_requests (reviewer_id);

CREATE INDEX ix_break_glass_requests_3 ON break_glass_requests (tenant_id);

ALTER TABLE academic_departments ADD CONSTRAINT fk_academic_departments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE academic_departments ADD CONSTRAINT fk_academic_departments_2 FOREIGN KEY (catalog_department_id, tenant_id) REFERENCES departments (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_academic_departments_1 ON academic_departments (catalog_department_id, tenant_id);

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_2 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_3 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_faculty_profiles_1 ON faculty_profiles (tenant_id, department_id);

ALTER TABLE student_profiles ADD CONSTRAINT fk_student_profiles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE student_profiles ADD CONSTRAINT fk_student_profiles_2 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_2 FOREIGN KEY (catalog_program_id, tenant_id) REFERENCES college_programs (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_3 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_4 FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_program_offerings_1 ON program_offerings (catalog_program_id, tenant_id);

CREATE INDEX ix_program_offerings_2 ON program_offerings (tenant_id, department_id);

CREATE INDEX ix_program_offerings_3 ON program_offerings (confirmed_by);

ALTER TABLE academic_sessions ADD CONSTRAINT fk_academic_sessions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_3 FOREIGN KEY (tenant_id, admission_session_id) REFERENCES academic_sessions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_cohorts_1 ON cohorts (tenant_id, admission_session_id);

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_curriculum_versions_1 ON curriculum_versions (created_by);

CREATE INDEX ix_curriculum_versions_2 ON curriculum_versions (approved_by);

ALTER TABLE subjects ADD CONSTRAINT fk_subjects_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subjects ADD CONSTRAINT fk_subjects_2 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_subjects_1 ON subjects (tenant_id, department_id);

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_2 FOREIGN KEY (tenant_id, curriculum_id) REFERENCES curriculum_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_3 FOREIGN KEY (tenant_id, subject_id) REFERENCES subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_curriculum_subjects_1 ON curriculum_subjects (tenant_id, subject_id);

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_2 FOREIGN KEY (tenant_id, cohort_id, program_id) REFERENCES cohorts (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_3 FOREIGN KEY (tenant_id, curriculum_id, program_id) REFERENCES curriculum_versions (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_4 FOREIGN KEY (tenant_id, session_id) REFERENCES academic_sessions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_cohort_terms_1 ON cohort_terms (tenant_id, cohort_id, program_id);

CREATE INDEX ix_cohort_terms_2 ON cohort_terms (tenant_id, curriculum_id, program_id);

CREATE INDEX ix_cohort_terms_3 ON cohort_terms (tenant_id, session_id);

ALTER TABLE sections ADD CONSTRAINT fk_sections_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE sections ADD CONSTRAINT fk_sections_2 FOREIGN KEY (tenant_id, cohort_term_id, cohort_id) REFERENCES cohort_terms (tenant_id, id, cohort_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_sections_1 ON sections (tenant_id, cohort_term_id, cohort_id);

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_2 FOREIGN KEY (tenant_id, student_id) REFERENCES student_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_3 FOREIGN KEY (tenant_id, cohort_id) REFERENCES cohorts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_4 FOREIGN KEY (tenant_id, previous_enrollment_id) REFERENCES enrollments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_enrollments_1 ON enrollments (tenant_id, student_id);

CREATE INDEX ix_enrollments_2 ON enrollments (tenant_id, cohort_id);

CREATE INDEX ix_enrollments_3 ON enrollments (tenant_id, previous_enrollment_id);

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_2 FOREIGN KEY (tenant_id, enrollment_id, cohort_id) REFERENCES enrollments (tenant_id, id, cohort_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_3 FOREIGN KEY (tenant_id, section_id, cohort_id, cohort_term_id) REFERENCES sections (tenant_id, id, cohort_id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_section_enrollments_1 ON section_enrollments (tenant_id, enrollment_id, cohort_id);

CREATE INDEX ix_section_enrollments_2 ON section_enrollments (tenant_id, section_id, cohort_id, cohort_term_id);

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_2 FOREIGN KEY (tenant_id, section_id) REFERENCES sections (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_4 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_mapping_versions_1 ON mapping_versions (created_by);

CREATE INDEX ix_mapping_versions_2 ON mapping_versions (reviewed_by);

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_2 FOREIGN KEY (tenant_id, mapping_id, section_id) REFERENCES mapping_versions (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_3 FOREIGN KEY (tenant_id, curriculum_subject_id) REFERENCES curriculum_subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_subject_offerings_1 ON subject_offerings (tenant_id, mapping_id, section_id);

CREATE INDEX ix_subject_offerings_2 ON subject_offerings (tenant_id, curriculum_subject_id);

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_teaching_assignments_1 ON teaching_assignments (tenant_id, faculty_id);

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_2 FOREIGN KEY (tenant_id, subject_offering_id, section_id) REFERENCES subject_offerings (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_3 FOREIGN KEY (tenant_id, section_enrollment_id, section_id) REFERENCES section_enrollments (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_subject_enrollments_1 ON subject_enrollments (tenant_id, subject_offering_id, section_id);

CREATE INDEX ix_subject_enrollments_2 ON subject_enrollments (tenant_id, section_enrollment_id, section_id);

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_attendance_policies_1 ON attendance_policies (created_by);

CREATE INDEX ix_attendance_policies_2 ON attendance_policies (approved_by);

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_3 FOREIGN KEY (tenant_id, policy_id) REFERENCES attendance_policies (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_4 FOREIGN KEY (closed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_attendance_registers_1 ON attendance_registers (tenant_id, policy_id);

CREATE INDEX ix_attendance_registers_2 ON attendance_registers (closed_by);

ALTER TABLE attendance_periods ADD CONSTRAINT fk_attendance_periods_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_periods ADD CONSTRAINT fk_attendance_periods_2 FOREIGN KEY (tenant_id, register_id, subject_offering_id) REFERENCES attendance_registers (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_attendance_periods_1 ON attendance_periods (tenant_id, register_id, subject_offering_id);

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_2 FOREIGN KEY (tenant_id, period_id, subject_offering_id) REFERENCES attendance_periods (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_4 FOREIGN KEY (recorded_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_5 FOREIGN KEY (tenant_id, correction_id) REFERENCES correction_requests (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_attendance_entries_1 ON attendance_entries (tenant_id, period_id, subject_offering_id);

CREATE INDEX ix_attendance_entries_2 ON attendance_entries (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_attendance_entries_3 ON attendance_entries (recorded_by);

CREATE INDEX ix_attendance_entries_4 ON attendance_entries (tenant_id, correction_id);

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_assessment_schemes_1 ON assessment_schemes (created_by);

CREATE INDEX ix_assessment_schemes_2 ON assessment_schemes (approved_by);

ALTER TABLE assessments ADD CONSTRAINT fk_assessments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessments ADD CONSTRAINT fk_assessments_2 FOREIGN KEY (tenant_id, scheme_id, subject_offering_id) REFERENCES assessment_schemes (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_assessments_1 ON assessments (tenant_id, scheme_id, subject_offering_id);

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_2 FOREIGN KEY (tenant_id, assessment_id, subject_offering_id) REFERENCES assessments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_4 FOREIGN KEY (recorded_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_5 FOREIGN KEY (published_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_6 FOREIGN KEY (tenant_id, correction_id) REFERENCES correction_requests (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_mark_entries_1 ON mark_entries (tenant_id, assessment_id, subject_offering_id);

CREATE INDEX ix_mark_entries_2 ON mark_entries (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_mark_entries_3 ON mark_entries (recorded_by);

CREATE INDEX ix_mark_entries_4 ON mark_entries (published_by);

CREATE INDEX ix_mark_entries_5 ON mark_entries (tenant_id, correction_id);

ALTER TABLE file_assets ADD CONSTRAINT fk_file_assets_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE file_assets ADD CONSTRAINT fk_file_assets_2 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_file_assets_1 ON file_assets (created_by);

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_tasks_1 ON tasks (tenant_id, subject_offering_id);

CREATE INDEX ix_tasks_2 ON tasks (created_by);

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_2 FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_task_versions_1 ON task_versions (created_by);

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_2 FOREIGN KEY (tenant_id, task_version_id) REFERENCES task_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_3 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_task_files_1 ON task_files (tenant_id, file_id);

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_2 FOREIGN KEY (tenant_id, task_id, subject_offering_id) REFERENCES tasks (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_task_extensions_1 ON task_extensions (tenant_id, task_id, subject_offering_id);

CREATE INDEX ix_task_extensions_2 ON task_extensions (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_task_extensions_3 ON task_extensions (approved_by);

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_2 FOREIGN KEY (tenant_id, task_id, subject_offering_id) REFERENCES tasks (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_3 FOREIGN KEY (tenant_id, task_version_id, task_id) REFERENCES task_versions (tenant_id, id, task_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_4 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_5 FOREIGN KEY (submitted_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_submission_attempts_1 ON submission_attempts (tenant_id, task_id, subject_offering_id);

CREATE INDEX ix_submission_attempts_2 ON submission_attempts (tenant_id, task_version_id, task_id);

CREATE INDEX ix_submission_attempts_3 ON submission_attempts (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_submission_attempts_4 ON submission_attempts (submitted_by);

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_2 FOREIGN KEY (tenant_id, attempt_id) REFERENCES submission_attempts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_3 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_submission_files_1 ON submission_files (tenant_id, file_id);

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_2 FOREIGN KEY (tenant_id, attempt_id) REFERENCES submission_attempts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_3 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_submission_reviews_1 ON submission_reviews (reviewed_by);

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_3 FOREIGN KEY (tenant_id, attendance_policy_id, program_id) REFERENCES attendance_policies (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_4 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_5 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_clearance_policies_1 ON clearance_policies (tenant_id, attendance_policy_id, program_id);

CREATE INDEX ix_clearance_policies_2 ON clearance_policies (created_by);

CREATE INDEX ix_clearance_policies_3 ON clearance_policies (approved_by);

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_2 FOREIGN KEY (tenant_id, cohort_term_id, program_id) REFERENCES cohort_terms (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_3 FOREIGN KEY (tenant_id, policy_id, program_id) REFERENCES clearance_policies (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_exam_cycles_1 ON exam_cycles (tenant_id, cohort_term_id, program_id);

CREATE INDEX ix_exam_cycles_2 ON exam_cycles (tenant_id, policy_id, program_id);

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_2 FOREIGN KEY (tenant_id, exam_cycle_id, cohort_term_id) REFERENCES exam_cycles (tenant_id, id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_3 FOREIGN KEY (tenant_id, section_enrollment_id, cohort_term_id) REFERENCES section_enrollments (tenant_id, id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_exam_cases_1 ON exam_cases (tenant_id, exam_cycle_id, cohort_term_id);

CREATE INDEX ix_exam_cases_2 ON exam_cases (tenant_id, section_enrollment_id, cohort_term_id);

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_2 FOREIGN KEY (tenant_id, case_id, section_enrollment_id) REFERENCES exam_cases (tenant_id, id, section_enrollment_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_3 FOREIGN KEY (tenant_id, subject_enrollment_id, section_enrollment_id) REFERENCES subject_enrollments (tenant_id, id, section_enrollment_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_case_requirements_1 ON case_requirements (tenant_id, case_id, section_enrollment_id);

CREATE INDEX ix_case_requirements_2 ON case_requirements (tenant_id, subject_enrollment_id, section_enrollment_id);

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_2 FOREIGN KEY (tenant_id, requirement_id) REFERENCES case_requirements (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_3 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_subject_signoffs_1 ON subject_signoffs (actor_id);

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_2 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_3 FOREIGN KEY (tenant_id, requirement_id, case_id) REFERENCES case_requirements (tenant_id, id, case_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_4 FOREIGN KEY (tenant_id, evidence_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_5 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_6 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_case_exceptions_1 ON case_exceptions (tenant_id, case_id);

CREATE INDEX ix_case_exceptions_2 ON case_exceptions (tenant_id, requirement_id, case_id);

CREATE INDEX ix_case_exceptions_3 ON case_exceptions (tenant_id, evidence_file_id);

CREATE INDEX ix_case_exceptions_4 ON case_exceptions (requested_by);

CREATE INDEX ix_case_exceptions_5 ON case_exceptions (reviewed_by);

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_2 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_3 FOREIGN KEY (tenant_id, policy_id) REFERENCES clearance_policies (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_4 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_clearance_decisions_1 ON clearance_decisions (tenant_id, policy_id);

CREATE INDEX ix_clearance_decisions_2 ON clearance_decisions (actor_id);

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_2 FOREIGN KEY (tenant_id, decision_id, case_id) REFERENCES clearance_decisions (tenant_id, id, case_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_3 FOREIGN KEY (tenant_id, receipt_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_4 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_forwarding_events_1 ON forwarding_events (tenant_id, decision_id, case_id);

CREATE INDEX ix_forwarding_events_2 ON forwarding_events (tenant_id, receipt_file_id);

CREATE INDEX ix_forwarding_events_3 ON forwarding_events (actor_id);

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_2 FOREIGN KEY (tenant_id, attendance_entry_id) REFERENCES attendance_entries (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_3 FOREIGN KEY (tenant_id, mark_entry_id) REFERENCES mark_entries (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_4 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_5 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_6 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_7 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_correction_requests_1 ON correction_requests (tenant_id, attendance_entry_id);

CREATE INDEX ix_correction_requests_2 ON correction_requests (tenant_id, mark_entry_id);

CREATE INDEX ix_correction_requests_3 ON correction_requests (tenant_id, case_id);

CREATE INDEX ix_correction_requests_4 ON correction_requests (tenant_id, member_id);

CREATE INDEX ix_correction_requests_5 ON correction_requests (requested_by);

CREATE INDEX ix_correction_requests_6 ON correction_requests (reviewed_by);

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_2 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_tenant_config_versions_1 ON tenant_config_versions (created_by);

CREATE INDEX ix_tenant_config_versions_2 ON tenant_config_versions (approved_by);

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_2 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_4 FOREIGN KEY (tenant_id, source_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_import_jobs_1 ON import_jobs (requested_by);

CREATE INDEX ix_import_jobs_2 ON import_jobs (approved_by);

CREATE INDEX ix_import_jobs_3 ON import_jobs (tenant_id, source_file_id);

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_2 FOREIGN KEY (tenant_id, job_id) REFERENCES import_jobs (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_3 FOREIGN KEY (tenant_id, result_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_import_rows_1 ON import_rows (tenant_id, result_member_id);

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_audit_events_1 ON audit_events (tenant_id, created_at, id);

CREATE INDEX ix_audit_events_2 ON audit_events (actor_id);

CREATE INDEX ix_audit_events_3 ON audit_events (grant_id);

ALTER TABLE platform_audit_events ADD CONSTRAINT fk_platform_audit_events_1 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_platform_audit_events_1 ON platform_audit_events (actor_id);

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_idempotency_keys_1 ON idempotency_keys (actor_id);

CREATE INDEX ix_idempotency_keys_2 ON idempotency_keys (grant_id);

ALTER TABLE outbox_events ADD CONSTRAINT fk_outbox_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_outbox_events_1 ON outbox_events (tenant_id, state, available_at, id);

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_2 FOREIGN KEY (tenant_id, recipient_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_3 FOREIGN KEY (tenant_id, event_id) REFERENCES outbox_events (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_notifications_1 ON notifications (tenant_id, event_id);

ALTER TABLE notification_preferences ADD CONSTRAINT fk_notification_preferences_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_preferences ADD CONSTRAINT fk_notification_preferences_2 FOREIGN KEY (tenant_id, recipient_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_deliveries ADD CONSTRAINT fk_notification_deliveries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_deliveries ADD CONSTRAINT fk_notification_deliveries_2 FOREIGN KEY (tenant_id, notification_id) REFERENCES notifications (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_4 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_export_jobs_1 ON export_jobs (actor_id);

CREATE INDEX ix_export_jobs_2 ON export_jobs (grant_id);

CREATE INDEX ix_export_jobs_3 ON export_jobs (tenant_id, file_id);

ALTER TABLE migration_crosswalk ADD CONSTRAINT fk_migration_crosswalk_1 FOREIGN KEY (run_id) REFERENCES migration_runs (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_1 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_2 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_3 FOREIGN KEY (target_tenant_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_4 FOREIGN KEY (target_university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_governance_requests_1 ON governance_requests (requested_by);

CREATE INDEX ix_governance_requests_2 ON governance_requests (reviewed_by);

CREATE INDEX ix_governance_requests_3 ON governance_requests (target_tenant_id);

CREATE INDEX ix_governance_requests_4 ON governance_requests (target_university_id);

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_2 FOREIGN KEY (tenant_id, mapping_id) REFERENCES mapping_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_3 FOREIGN KEY (tenant_id, confirmed_curriculum_subject_id) REFERENCES curriculum_subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_mapping_subject_proposals_1 ON mapping_subject_proposals (tenant_id, confirmed_curriculum_subject_id);

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_2 FOREIGN KEY (tenant_id, subject_proposal_id) REFERENCES mapping_subject_proposals (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_mapping_teacher_proposals_1 ON mapping_teacher_proposals (tenant_id, faculty_id);

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_4 FOREIGN KEY (tenant_id, replaces_assignment_id, subject_offering_id) REFERENCES teaching_assignments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_5 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_6 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_teacher_change_requests_1 ON teacher_change_requests (tenant_id, subject_offering_id);

CREATE INDEX ix_teacher_change_requests_2 ON teacher_change_requests (tenant_id, faculty_id);

CREATE INDEX ix_teacher_change_requests_3 ON teacher_change_requests (tenant_id, replaces_assignment_id, subject_offering_id);

CREATE INDEX ix_teacher_change_requests_4 ON teacher_change_requests (requested_by);

CREATE INDEX ix_teacher_change_requests_5 ON teacher_change_requests (reviewed_by);

CREATE UNIQUE INDEX one_live_mapping ON mapping_versions (tenant_id,section_id) WHERE state = 'PUBLISHED';

CREATE UNIQUE INDEX one_live_section ON section_enrollments (tenant_id,enrollment_id,cohort_term_id) WHERE state = 'ACTIVE' AND ends_on IS NULL;

CREATE UNIQUE INDEX one_live_program_enrollment ON enrollments (tenant_id,student_id,cohort_id) WHERE state='ACTIVE' AND ended_on IS NULL;

CREATE UNIQUE INDEX one_live_config ON tenant_config_versions (tenant_id) WHERE state='ACTIVE';

COMMIT;
