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

COMMIT;
