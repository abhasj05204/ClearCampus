BEGIN;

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

COMMIT;
