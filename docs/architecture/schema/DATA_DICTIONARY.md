# F03 complete relational data dictionary
SQL is authoritative. Composite FK and uniqueness deliberately repeat tenant or parent ID to fence scope; business descriptions below, SQL defaults and FK actions exact. Every FK RESTRICT on update/delete. All columns listed. Nullable means SQL NULL, not empty-string placeholder.

## courses (catalog)
Phase 1 v1.5 strict public courses observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** code; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| code | text | no | — | code |
| name | text | no | — | name |
| degree_level | text | no | — | degree level |
| typical_years | integer | yes | — | typical years |
| typical_term_system | text | no | — | typical term system |
| remarks | text | no | — | remarks |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## data_sources (catalog)
Phase 1 v1.5 strict public data sources observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** url; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| url | text | no | — | url |
| title | text | no | — | title |
| source_type | text | no | — | source type |
| publication_date | date | yes | — | publication date |
| document_session | text | yes | — | document session |
| retrieved_on | date | no | — | retrieved on |
| official | boolean | no | — | official |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## specializations (catalog)
Phase 1 v1.5 strict public specializations observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** normalized_name; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| name | text | no | — | name |
| normalized_name | text | no | — | normalized name |
| scope | text | no | — | scope |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## states (catalog)
Phase 1 v1.5 strict public states observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| name | text | no | — | name |
| country | text | no | — | country |
| state_code | text | no | — | state code |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## college_groups (catalog)
Phase 1 v1.5 strict public college groups observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| name | text | no | — | name |
| source_id | uuid | no | — | source id |
| verification_status | text | no | — | verification status |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (source_id) → data_sources(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- source_id

## districts (catalog)
Phase 1 v1.5 strict public districts observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| name | text | no | — | name |
| state_id | uuid | no | — | state id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (state_id) → states(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- state_id

## colleges (catalog)
Phase 1 v1.5 strict public colleges observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** key; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| key | text | no | — | key |
| official_name | text | no | — | official name |
| short_name | text | no | — | short name |
| group_id | uuid | yes | — | group id |
| category | text | no | — | category |
| ownership | text | no | — | ownership |
| autonomous_status | text | no | — | autonomous status |
| district_id | uuid | no | — | district id |
| locality | text | no | — | locality |
| address | text | yes | — | address |
| established_year | integer | yes | — | established year |
| official_identifier | text | yes | — | official identifier |
| website_or_source | text | no | — | website or source |
| status | text | no | — | status |
| verification_status | text | no | — | verification status |
| source_id | uuid | no | — | source id |
| verification_date | date | no | — | verification date |
| remarks | text | no | — | remarks |
| establishment_address_source_id | uuid | yes | — | establishment address source id |
| dte_identity_source_id | uuid | yes | — | dte identity source id |
| dte_reported_established_year | integer | yes | — | dte reported established year |
| dte_reported_institution_type | text | yes | — | dte reported institution type |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (group_id) → college_groups(id)
- (district_id) → districts(id)
- (source_id) → data_sources(id)
- (establishment_address_source_id) → data_sources(id)
- (dte_identity_source_id) → data_sources(id)
**Checks:**
- `verification_status = 'VERIFIED'`
- `status = 'ACTIVE'`
**Indexes (in addition to PK/unique):**
- group_id
- district_id
- source_id
- establishment_address_source_id
- dte_identity_source_id

## universities (catalog)
Phase 1 v1.5 strict public universities observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** key; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| key | text | no | — | key |
| official_name | text | no | — | official name |
| abbreviation | text | no | — | abbreviation |
| authority_type | text | no | — | authority type |
| degree_awarding_authority | boolean | no | — | degree awarding authority |
| district_id | uuid | no | — | district id |
| city | text | no | — | city |
| established_year | integer | yes | — | established year |
| official_website | text | no | — | official website |
| official_address | text | yes | — | official address |
| ugc_recognition | text | yes | — | ugc recognition |
| official_code | text | yes | — | official code |
| status | text | no | — | status |
| verification_status | text | no | — | verification status |
| source_id | uuid | no | — | source id |
| verification_date | date | no | — | verification date |
| remarks | text | no | — | remarks |
| recognition_source_id | uuid | no | — | recognition source id |
| recognition_notes | text | no | — | recognition notes |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (district_id) → districts(id)
- (source_id) → data_sources(id)
- (recognition_source_id) → data_sources(id)
**Checks:**
- `verification_status = 'VERIFIED'`
- `status = 'ACTIVE' AND degree_awarding_authority`
**Indexes (in addition to PK/unique):**
- district_id
- source_id
- recognition_source_id

## college_affiliations (catalog)
Phase 1 v1.5 strict public college affiliations observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** id,college_id,university_id; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| college_id | uuid | no | — | college id |
| university_id | uuid | no | — | university id |
| relationship_type | text | no | — | relationship type |
| scope | text | no | — | scope |
| valid_from | date | yes | — | valid from |
| valid_to | date | yes | — | valid to |
| document_session | text | yes | — | document session |
| verification_status | text | no | — | verification status |
| source_id | uuid | no | — | source id |
| remarks | text | no | — | remarks |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (college_id) → colleges(id)
- (university_id) → universities(id)
- (source_id) → data_sources(id)
**Checks:**
- `valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from`
- `verification_status = 'VERIFIED'`
**Indexes (in addition to PK/unique):**
- college_id
- university_id
- source_id

## departments (catalog)
Phase 1 v1.5 strict public departments observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** id,college_id; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| college_id | uuid | no | — | college id |
| name | text | no | — | name |
| department_code | text | yes | — | department code |
| mapping_type | text | no | — | mapping type |
| verification_status | text | no | — | verification status |
| source_id | uuid | no | — | source id |
| remarks | text | no | — | remarks |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (college_id) → colleges(id)
- (source_id) → data_sources(id)
**Checks:**
- `verification_status = 'VERIFIED'`
**Indexes (in addition to PK/unique):**
- college_id
- source_id

## institution_relationships (catalog)
Phase 1 v1.5 strict public institution relationships observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| college_id | uuid | no | — | college id |
| university_id | uuid | no | — | university id |
| relationship_type | text | no | — | relationship type |
| parent_college_id | uuid | yes | — | parent college id |
| source_id | uuid | no | — | source id |
| verification_status | text | no | — | verification status |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (college_id) → colleges(id)
- (university_id) → universities(id)
- (parent_college_id) → colleges(id)
- (source_id) → data_sources(id)
**Checks:**
- `verification_status = 'VERIFIED'`
**Indexes (in addition to PK/unique):**
- college_id
- university_id
- parent_college_id
- source_id

## college_programs (catalog)
Phase 1 v1.5 strict public college programs observation; stable seed ID and source fields preserved
**PK:** id; **Unique:** id,college_id; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| college_id | uuid | no | — | college id |
| university_id | uuid | yes | — | university id |
| affiliation_id | uuid | yes | — | affiliation id |
| course_id | uuid | no | — | course id |
| department_id | uuid | yes | — | department id |
| specialization_id | uuid | yes | — | specialization id |
| source_program_name | text | no | — | source program name |
| academic_session | text | yes | — | academic session |
| duration_years | integer | yes | — | duration years |
| term_system | text | no | — | term system |
| published_intake | integer | yes | — | published intake |
| intake_basis | text | yes | — | intake basis |
| program_status | text | no | — | program status |
| verification_status | text | no | — | verification status |
| source_id | uuid | no | — | source id |
| verification_date | date | no | — | verification date |
| remarks | text | no | — | remarks |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (college_id) → colleges(id)
- (university_id) → universities(id)
- (affiliation_id) → college_affiliations(id)
- (course_id) → courses(id)
- (department_id) → departments(id)
- (specialization_id) → specializations(id)
- (source_id) → data_sources(id)
- (affiliation_id, college_id, university_id) → college_affiliations(id, college_id, university_id)
- (department_id, college_id) → departments(id, college_id)
**Checks:**
- `published_intake IS NULL OR published_intake >= 0`
- `duration_years IS NULL OR duration_years > 0`
- `verification_status = 'VERIFIED'`
- `university_id IS NOT NULL AND academic_session IS NOT NULL AND program_status='OFFERED_CATALOG'`
**Indexes (in addition to PK/unique):**
- college_id
- university_id
- affiliation_id
- course_id
- department_id
- specialization_id
- source_id
- affiliation_id,college_id,university_id
- department_id,college_id

## catalog_releases (governance)
Immutable signed-off source manifest; one release per version/hash
**PK:** id; **Unique:** version; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| version | text | no | — | version |
| archive_sha256 | text | no | — | archive sha256 |
| seed_sha256 | text | no | — | seed sha256 |
| manifest | jsonb | no | — | manifest |
| approved_at | timestamptz | yes | — | approved at |
| approved_by | uuid | yes | — | approved by |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (approved_by) → users(id)
**Checks:**
- `state IN ('STAGED','APPROVED','RETIRED')`
**Indexes (in addition to PK/unique):**
- approved_by

## catalog_release_records (governance)
Immutable source row snapshot, release-local lineage and disposition (not runtime authority)
**PK:** id; **Unique:** release_id,source_table,source_key; **RLS:** restricted role grants; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| release_id | uuid | no | — | release id |
| source_table | text | no | — | source table |
| source_key | text | no | — | source key |
| payload | jsonb | no | — | payload |
| row_sha256 | text | no | — | row sha256 |
| disposition | text | no | — | disposition |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (release_id) → catalog_releases(id)
**Checks:**
- `disposition IN ('STRICT','HISTORICAL','REVIEW')`
**Indexes (in addition to PK/unique):**

## catalog_review_items (governance)
Unresolved offering/institution/gap/conflict/status evidence; no FK into enrollment
**PK:** id; **Unique:** release_id,category,source_key; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| release_id | uuid | no | — | release id |
| category | text | no | — | category |
| source_key | text | no | — | source key |
| reason | text | no | — | reason |
| payload | jsonb | no | — | payload |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (release_id) → catalog_releases(id)
**Checks:**
- `state IN ('OPEN','IN_REVIEW','RESOLVED','REJECTED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**

## catalog_review_events (governance)
Review decision history with evidence; promotion requires separately approved release
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| item_id | uuid | no | — | item id |
| actor_id | uuid | no | — | actor id |
| decision | text | no | — | decision |
| evidence_uri | text | no | — | evidence uri |
| reason | text | no | — | reason |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (item_id) → catalog_review_items(id)
- (actor_id) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- item_id
- actor_id

## users (identity)
Global principal, never tenant authorization by email
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| display_name | text | no | — | display name |
| email | text | yes | — | email |
| disabled_at | timestamptz | yes | — | disabled at |
| auth_epoch | integer | no | 1 | auth epoch |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
- `auth_epoch >= 1`
**Indexes (in addition to PK/unique):**

## identities (identity)
Verified OIDC issuer and stable subject; link by approved invite
**PK:** id; **Unique:** issuer,subject; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| user_id | uuid | no | — | user id |
| issuer | text | no | — | issuer |
| subject | text | no | — | subject |
| email_verified_at | timestamptz | yes | — | email verified at |
| linked_at | timestamptz | no | now() | linked at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (user_id) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- user_id

## sessions (identity)
Opaque token hash (no raw tokens), server revocation and auth epoch
**PK:** id; **Unique:** token_hash; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| user_id | uuid | no | — | user id |
| token_hash | text | no | — | token hash |
| auth_epoch | integer | no | — | auth epoch |
| expires_at | timestamptz | no | — | expires at |
| revoked_at | timestamptz | yes | — | revoked at |
| mfa_at | timestamptz | yes | — | mfa at |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (user_id) → users(id)
**Checks:**
- `expires_at > created_at`
- `auth_epoch >= 1`
**Indexes (in addition to PK/unique):**
- user_id

## tenants (identity)
Approved institution activation, same ID as catalog college, not auto seeded
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | — | id |
| state | text | no | — | state |
| activated_by | uuid | yes | — | activated by |
| activated_at | timestamptz | yes | — | activated at |
| timezone | text | no | 'Asia/Kolkata' | timezone |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (id) → colleges(id)
- (activated_by) → users(id)
**Checks:**
- `state IN ('PENDING','ACTIVE','SUSPENDED')`
- `state <> 'ACTIVE' OR (activated_by IS NOT NULL AND activated_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- activated_by

## members (identity)
Tenant identity membership; not a role grant
**PK:** id; **Unique:** tenant_id,user_id; tenant_id,institution_code; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| user_id | uuid | no | — | user id |
| institution_code | text | no | — | institution code |
| status | text | no | — | status |
| joined_on | date | no | — | joined on |
| left_on | date | yes | — | left on |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (user_id) → users(id)
**Checks:**
- `status IN ('INVITED','ACTIVE','SUSPENDED','LEFT')`
- `left_on IS NULL OR left_on >= joined_on`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- user_id

## roles (identity)
Exactly seven role identifiers
**PK:** code; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| code | text | no | — | code |
| label | text | no | — | label |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## permissions (identity)
Resource action ceiling definitions
**PK:** code; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| code | text | no | — | code |
| description | text | no | — | description |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## role_permissions (identity)
Maximum actionable permissions for each role
**PK:** role_code, permission_code; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| role_code | text | no | — | role code |
| permission_code | text | no | — | permission code |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (role_code) → roles(code)
- (permission_code) → permissions(code)
**Checks:**
**Indexes (in addition to PK/unique):**
- permission_code

## role_grants (identity)
Explicit acting context, time-bound grant with role and scope
**PK:** id; **Unique:** id,role_code; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| user_id | uuid | no | — | user id |
| role_code | text | no | — | role code |
| tenant_id | uuid | yes | — | tenant id |
| university_id | uuid | yes | — | university id |
| department_id | uuid | yes | — | department id |
| section_id | uuid | yes | — | section id |
| starts_at | timestamptz | no | — | starts at |
| ends_at | timestamptz | yes | — | ends at |
| revoked_at | timestamptz | yes | — | revoked at |
| granted_by | uuid | no | — | granted by |
| approved_by | uuid | no | — | approved by |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (user_id) → users(id)
- (granted_by) → users(id)
- (approved_by) → users(id)
- (role_code) → roles(code)
- (tenant_id) → tenants(id)
- (university_id) → universities(id)
- (tenant_id, user_id) → members(tenant_id, user_id)
- (tenant_id, department_id) → academic_departments(tenant_id, id)
- (tenant_id, section_id) → sections(tenant_id, id)
**Checks:**
- `ends_at IS NULL OR ends_at > starts_at`
- `granted_by <> approved_by`
- `(role_code = 'SUPER_ADMIN' AND tenant_id IS NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code = 'UNIVERSITY_ADMIN' AND tenant_id IS NULL AND university_id IS NOT NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code IN ('COLLEGE_ADMIN','FACULTY','STUDENT') AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NULL) OR (role_code = 'HOD' AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NOT NULL AND section_id IS NULL) OR (role_code = 'COORDINATOR' AND tenant_id IS NOT NULL AND university_id IS NULL AND department_id IS NULL AND section_id IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- user_id
- granted_by
- approved_by
- role_code
- tenant_id
- university_id
- tenant_id,user_id
- tenant_id,department_id
- tenant_id,section_id

## grant_permissions (identity)
Explicit allow subset of role ceiling; no row means deny
**PK:** grant_id, permission_code; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| grant_id | uuid | no | — | grant id |
| role_code | text | no | — | role code |
| permission_code | text | no | — | permission code |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (grant_id, role_code) → role_grants(id, role_code)
- (role_code, permission_code) → role_permissions(role_code, permission_code)
**Checks:**
**Indexes (in addition to PK/unique):**
- grant_id,role_code
- role_code,permission_code

## invitations (identity)
Hashed expiring one-time invite; target scope approved separately
**PK:** id; **Unique:** token_hash; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | tenant id |
| email | text | no | — | email |
| token_hash | text | no | — | token hash |
| requested_role | text | no | — | requested role |
| issued_by | uuid | no | — | issued by |
| expires_at | timestamptz | no | — | expires at |
| claimed_by | uuid | yes | — | claimed by |
| claimed_at | timestamptz | yes | — | claimed at |
| revoked_at | timestamptz | yes | — | revoked at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (requested_role) → roles(code)
- (issued_by) → users(id)
- (claimed_by) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id
- requested_role
- issued_by
- claimed_by

## break_glass_requests (identity)
Time-boxed reviewed support request; read-only explicit target
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| requester_id | uuid | no | — | requester id |
| reviewer_id | uuid | yes | — | reviewer id |
| tenant_id | uuid | no | — | tenant id |
| reason | text | no | — | reason |
| resource_ref | text | no | — | resource ref |
| expires_at | timestamptz | no | — | expires at |
| state | text | no | — | state |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (requester_id) → users(id)
- (reviewer_id) → users(id)
- (tenant_id) → tenants(id)
**Checks:**
- `reviewer_id IS NULL OR reviewer_id <> requester_id`
- `state IN ('PENDING','APPROVED','DENIED','REVOKED')`
**Indexes (in addition to PK/unique):**
- requester_id
- reviewer_id
- tenant_id

## academic_departments (academic)
Institution-confirmed department; optional Phase1 evidence
**PK:** id; **Unique:** tenant_id,code; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| catalog_department_id | uuid | yes | — | catalog department id |
| code | text | no | — | code |
| name | text | no | — | name |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (catalog_department_id, tenant_id) → departments(id, college_id)
**Checks:**
- `state IN ('DRAFT','ACTIVE','RETIRED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- catalog_department_id,tenant_id

## faculty_profiles (academic)
Faculty profile and owning department
**PK:** id; **Unique:** tenant_id,member_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| member_id | uuid | no | — | member id |
| department_id | uuid | no | — | department id |
| designation | text | yes | — | designation |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, member_id) → members(tenant_id, id)
- (tenant_id, department_id) → academic_departments(tenant_id, id)
**Checks:**
- `state IN ('ACTIVE','INACTIVE')`
**Indexes (in addition to PK/unique):**
- tenant_id,department_id

## student_profiles (academic)
Student academic identity, institutional code distinct from IdP
**PK:** id; **Unique:** tenant_id,member_id; tenant_id,registration_code; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| member_id | uuid | no | — | member id |
| registration_code | text | no | — | registration code |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, member_id) → members(tenant_id, id)
**Checks:**
- `state IN ('ACTIVE','INACTIVE')`
**Indexes (in addition to PK/unique):**

## program_offerings (academic)
Institution-certified offering linked to exact catalog observation
**PK:** id; **Unique:** tenant_id,program_code,effective_from; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| catalog_program_id | uuid | no | — | catalog program id |
| department_id | uuid | no | — | department id |
| program_code | text | no | — | program code |
| term_system | text | no | — | term system |
| duration_years | integer | no | — | duration years |
| term_count | integer | no | — | term count |
| effective_from | date | no | — | effective from |
| effective_to | date | yes | — | effective to |
| evidence_uri | text | no | — | evidence uri |
| confirmed_by | uuid | no | — | confirmed by |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (catalog_program_id, tenant_id) → college_programs(id, college_id)
- (tenant_id, department_id) → academic_departments(tenant_id, id)
- (confirmed_by) → users(id)
**Checks:**
- `term_system IN ('SEMESTER','YEARLY')`
- `duration_years BETWEEN 1 AND 15`
- `term_count = duration_years * CASE WHEN term_system='SEMESTER' THEN 2 ELSE 1 END`
- `effective_to IS NULL OR effective_to >= effective_from`
- `state IN ('DRAFT','ACTIVE','RETIRED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- catalog_program_id,tenant_id
- tenant_id,department_id
- confirmed_by

## academic_sessions (academic)
Calendar academic session distinct from admission batch
**PK:** id; **Unique:** tenant_id,label; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| label | text | no | — | label |
| starts_on | date | no | — | starts on |
| ends_on | date | no | — | ends on |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
**Checks:**
- `ends_on >= starts_on`
- `state IN ('PLANNED','ACTIVE','CLOSED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**

## cohorts (academic)
Admission batch, stays constant during promotion
**PK:** id; **Unique:** tenant_id,program_id,code; tenant_id,id,program_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| program_id | uuid | no | — | program id |
| admission_session_id | uuid | no | — | admission session id |
| code | text | no | — | code |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, program_id) → program_offerings(tenant_id, id)
- (tenant_id, admission_session_id) → academic_sessions(tenant_id, id)
**Checks:**
- `state IN ('PLANNED','ACTIVE','COMPLETED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,admission_session_id

## curriculum_versions (academic)
Institution-confirmed curriculum version; never assume research syllabus
**PK:** id; **Unique:** tenant_id,program_id,version_label; tenant_id,id; tenant_id,id,program_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| program_id | uuid | no | — | program id |
| version_label | text | no | — | version label |
| effective_from | date | no | — | effective from |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| approved_by | uuid | yes | — | approved by |
| approved_at | timestamptz | yes | — | approved at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, program_id) → program_offerings(tenant_id, id)
- (created_by) → users(id)
- (approved_by) → users(id)
**Checks:**
- `state IN ('DRAFT','PUBLISHED','RETIRED')`
- `state = 'DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by AND approved_at IS NOT NULL)`
**Indexes (in addition to PK/unique):**
- created_by
- approved_by

## subjects (academic)
Tenant subject definitions; manual code unique, title is not identity
**PK:** id; **Unique:** tenant_id,code; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| code | text | no | — | code |
| title | text | no | — | title |
| department_id | uuid | yes | — | department id |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, department_id) → academic_departments(tenant_id, id)
**Checks:**
- `state IN ('ACTIVE','RETIRED')`
**Indexes (in addition to PK/unique):**
- tenant_id,department_id

## curriculum_subjects (academic)
Confirmed plan subject by curriculum and ordinal term; optional/elective explicit
**PK:** id; **Unique:** tenant_id,curriculum_id,term_no,subject_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| curriculum_id | uuid | no | — | curriculum id |
| subject_id | uuid | no | — | subject id |
| term_no | integer | no | — | term no |
| credits | numeric(6,2) | yes | — | credits |
| kind | text | no | — | kind |
| requirement | text | no | — | requirement |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, curriculum_id) → curriculum_versions(tenant_id, id)
- (tenant_id, subject_id) → subjects(tenant_id, id)
**Checks:**
- `term_no >= 1`
- `credits IS NULL OR credits >= 0`
- `kind IN ('THEORY','PRACTICAL','PROJECT','OTHER')`
- `requirement IN ('MANDATORY','ELECTIVE','OPTIONAL')`
**Indexes (in addition to PK/unique):**
- tenant_id,subject_id

## cohort_terms (academic)
Concrete term of cohort in particular academic session; repeat separate session
**PK:** id; **Unique:** tenant_id,cohort_id,session_id,term_no; tenant_id,id,cohort_id; tenant_id,id,program_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| cohort_id | uuid | no | — | cohort id |
| program_id | uuid | no | — | program id |
| session_id | uuid | no | — | session id |
| curriculum_id | uuid | no | — | curriculum id |
| year_no | integer | no | — | year no |
| term_no | integer | no | — | term no |
| starts_on | date | no | — | starts on |
| ends_on | date | no | — | ends on |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, cohort_id, program_id) → cohorts(tenant_id, id, program_id)
- (tenant_id, curriculum_id, program_id) → curriculum_versions(tenant_id, id, program_id)
- (tenant_id, session_id) → academic_sessions(tenant_id, id)
**Checks:**
- `year_no >= 1 AND term_no >= 1`
- `ends_on >= starts_on`
- `state IN ('PLANNED','ACTIVE','CLOSED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,cohort_id,program_id
- tenant_id,curriculum_id,program_id
- tenant_id,session_id

## sections (academic)
Class section for exactly one cohort term
**PK:** id; **Unique:** tenant_id,cohort_term_id,code; tenant_id,id; tenant_id,id,cohort_id,cohort_term_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| cohort_term_id | uuid | no | — | cohort term id |
| cohort_id | uuid | no | — | cohort id |
| code | text | no | — | code |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, cohort_term_id, cohort_id) → cohort_terms(tenant_id, id, cohort_id)
**Checks:**
- `state IN ('PLANNED','ACTIVE','CLOSED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,cohort_term_id,cohort_id

## enrollments (academic)
Program/cohort enrollment lineage; transfer/repeat history
**PK:** id; **Unique:** tenant_id,id; tenant_id,id,cohort_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| student_id | uuid | no | — | student id |
| cohort_id | uuid | no | — | cohort id |
| admitted_on | date | no | — | admitted on |
| ended_on | date | yes | — | ended on |
| state | text | no | — | state |
| previous_enrollment_id | uuid | yes | — | previous enrollment id |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, student_id) → student_profiles(tenant_id, id)
- (tenant_id, cohort_id) → cohorts(tenant_id, id)
- (tenant_id, previous_enrollment_id) → enrollments(tenant_id, id)
**Checks:**
- `ended_on IS NULL OR ended_on >= admitted_on`
- `state IN ('ACTIVE','WITHDRAWN','TRANSFERRED','COMPLETED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,student_id
- tenant_id,cohort_id
- tenant_id,previous_enrollment_id

## section_enrollments (academic)
Effective roster/section assignment; no older history rewritten
**PK:** id; **Unique:** tenant_id,enrollment_id,section_id,starts_on; tenant_id,id,section_id; tenant_id,id,cohort_term_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| enrollment_id | uuid | no | — | enrollment id |
| section_id | uuid | no | — | section id |
| cohort_id | uuid | no | — | cohort id |
| cohort_term_id | uuid | no | — | cohort term id |
| starts_on | date | no | — | starts on |
| ends_on | date | yes | — | ends on |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, enrollment_id, cohort_id) → enrollments(tenant_id, id, cohort_id)
- (tenant_id, section_id, cohort_id, cohort_term_id) → sections(tenant_id, id, cohort_id, cohort_term_id)
**Checks:**
- `ends_on IS NULL OR ends_on >= starts_on`
- `state IN ('ACTIVE','ENDED','WITHDRAWN')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,enrollment_id,cohort_id
- tenant_id,section_id,cohort_id,cohort_term_id

## mapping_versions (academic)
Coordinator draft and review/publication envelope
**PK:** id; **Unique:** tenant_id,section_id,revision; tenant_id,id,section_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| section_id | uuid | no | — | section id |
| revision | integer | no | — | revision |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| submitted_at | timestamptz | yes | — | submitted at |
| reviewed_by | uuid | yes | — | reviewed by |
| reviewed_at | timestamptz | yes | — | reviewed at |
| review_reason | text | yes | — | review reason |
| published_at | timestamptz | yes | — | published at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, section_id) → sections(tenant_id, id)
- (created_by) → users(id)
- (reviewed_by) → users(id)
**Checks:**
- `revision >= 1`
- `state IN ('DRAFT','SUBMITTED','REJECTED','PUBLISHED','SUPERSEDED')`
- `reviewed_by IS NULL OR reviewed_by <> created_by`
- `state NOT IN ('PUBLISHED','SUPERSEDED') OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL AND published_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- created_by
- reviewed_by

## subject_offerings (academic)
Version-specific section subject; same plan and term verified at publication
**PK:** id; **Unique:** tenant_id,mapping_id,curriculum_subject_id; tenant_id,id; tenant_id,id,section_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| section_id | uuid | no | — | section id |
| mapping_id | uuid | no | — | mapping id |
| curriculum_subject_id | uuid | no | — | curriculum subject id |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, mapping_id, section_id) → mapping_versions(tenant_id, id, section_id)
- (tenant_id, curriculum_subject_id) → curriculum_subjects(tenant_id, id)
**Checks:**
- `state IN ('DRAFT','ACTIVE','RETIRED')`
**Indexes (in addition to PK/unique):**
- tenant_id,mapping_id,section_id
- tenant_id,curriculum_subject_id

## teaching_assignments (academic)
One or more assigned teachers; dated replacement
**PK:** id; **Unique:** tenant_id,subject_offering_id,faculty_id,starts_on; tenant_id,id,subject_offering_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| faculty_id | uuid | no | — | faculty id |
| assignment_kind | text | no | — | assignment kind |
| starts_on | date | no | — | starts on |
| ends_on | date | yes | — | ends on |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id) → subject_offerings(tenant_id, id)
- (tenant_id, faculty_id) → faculty_profiles(tenant_id, id)
**Checks:**
- `ends_on IS NULL OR ends_on >= starts_on`
- `assignment_kind IN ('PRIMARY','CO_TEACHER')`
- `state IN ('PROPOSED','ACTIVE','ENDED')`
**Indexes (in addition to PK/unique):**
- tenant_id,faculty_id

## subject_enrollments (academic)
Student applicable to subject (including electives)
**PK:** id; **Unique:** tenant_id,subject_offering_id,section_enrollment_id,starts_on; tenant_id,id,subject_offering_id; tenant_id,id,section_enrollment_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| section_enrollment_id | uuid | no | — | section enrollment id |
| section_id | uuid | no | — | section id |
| starts_on | date | no | — | starts on |
| ends_on | date | yes | — | ends on |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id, section_id) → subject_offerings(tenant_id, id, section_id)
- (tenant_id, section_enrollment_id, section_id) → section_enrollments(tenant_id, id, section_id)
**Checks:**
- `ends_on IS NULL OR ends_on >= starts_on`
- `state IN ('ACTIVE','ENDED','WITHDRAWN')`
**Indexes (in addition to PK/unique):**
- tenant_id,subject_offering_id,section_id
- tenant_id,section_enrollment_id,section_id

## attendance_policies (attendance)
Versioned institutional attendance policy
**PK:** id; **Unique:** tenant_id,program_id,revision; tenant_id,id; tenant_id,id,program_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| program_id | uuid | no | — | program id |
| revision | integer | no | — | revision |
| threshold_pct | numeric(5,2) | no | — | threshold pct |
| zero_held_rule | text | no | — | zero held rule |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| approved_by | uuid | yes | — | approved by |
| effective_from | date | no | — | effective from |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, program_id) → program_offerings(tenant_id, id)
- (created_by) → users(id)
- (approved_by) → users(id)
**Checks:**
- `threshold_pct >= 0 AND threshold_pct <= 100`
- `zero_held_rule IN ('INCOMPLETE','EXPLICIT_EXEMPT')`
- `state IN ('DRAFT','PUBLISHED','RETIRED')`
- `state='DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by)`
**Indexes (in addition to PK/unique):**
- created_by
- approved_by

## attendance_registers (attendance)
One attendance mode and closure per offering
**PK:** id; **Unique:** tenant_id,subject_offering_id; tenant_id,id,subject_offering_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| policy_id | uuid | no | — | policy id |
| mode | text | no | — | mode |
| state | text | no | — | state |
| closed_by | uuid | yes | — | closed by |
| closed_at | timestamptz | yes | — | closed at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id) → subject_offerings(tenant_id, id)
- (tenant_id, policy_id) → attendance_policies(tenant_id, id)
- (closed_by) → users(id)
**Checks:**
- `mode IN ('MONTHLY','SESSION')`
- `state IN ('OPEN','CLOSED')`
- `state='OPEN' OR (closed_by IS NOT NULL AND closed_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,policy_id
- closed_by

## attendance_periods (attendance)
Expected period, even zero-held explicitly recorded
**PK:** id; **Unique:** tenant_id,register_id,starts_at; tenant_id,id,subject_offering_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| register_id | uuid | no | — | register id |
| subject_offering_id | uuid | no | — | subject offering id |
| starts_at | timestamptz | no | — | starts at |
| ends_at | timestamptz | no | — | ends at |
| planned_held | integer | no | — | planned held |
| state | text | no | — | state |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, register_id, subject_offering_id) → attendance_registers(tenant_id, id, subject_offering_id)
**Checks:**
- `ends_at > starts_at`
- `planned_held >= 0`
- `state IN ('PLANNED','RECORDED','CANCELLED')`
**Indexes (in addition to PK/unique):**
- tenant_id,register_id,subject_offering_id

## attendance_entries (attendance)
Append-only attendance revisions; latest accepted version used
**PK:** id; **Unique:** tenant_id,period_id,subject_enrollment_id,revision; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| period_id | uuid | no | — | period id |
| subject_offering_id | uuid | no | — | subject offering id |
| subject_enrollment_id | uuid | no | — | subject enrollment id |
| revision | integer | no | — | revision |
| attended | integer | yes | — | attended |
| held | integer | yes | — | held |
| record_state | text | no | — | record state |
| decision | text | no | — | decision |
| recorded_by | uuid | no | — | recorded by |
| reason | text | yes | — | reason |
| created_at | timestamptz | no | now() | created at |
| correction_id | uuid | yes | — | correction id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, period_id, subject_offering_id) → attendance_periods(tenant_id, id, subject_offering_id)
- (tenant_id, subject_enrollment_id, subject_offering_id) → subject_enrollments(tenant_id, id, subject_offering_id)
- (recorded_by) → users(id)
- (tenant_id, correction_id) → correction_requests(tenant_id, id)
**Checks:**
- `revision >= 1`
- `record_state IN ('RECORDED','EXCUSED','MISSING')`
- `decision IN ('ACCEPTED','PROPOSED','REJECTED')`
- `(record_state='RECORDED' AND attended IS NOT NULL AND held IS NOT NULL AND attended>=0 AND held>=attended) OR (record_state IN ('EXCUSED','MISSING') AND attended IS NULL AND held IS NULL)`
**Indexes (in addition to PK/unique):**
- tenant_id,period_id,subject_offering_id
- tenant_id,subject_enrollment_id,subject_offering_id
- recorded_by
- tenant_id,correction_id

## assessment_schemes (marks)
Versioned assessment scheme with sum-weight validation at publish
**PK:** id; **Unique:** tenant_id,subject_offering_id,revision; tenant_id,id,subject_offering_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| revision | integer | no | — | revision |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| approved_by | uuid | yes | — | approved by |
| published_at | timestamptz | yes | — | published at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id) → subject_offerings(tenant_id, id)
- (created_by) → users(id)
- (approved_by) → users(id)
**Checks:**
- `state IN ('DRAFT','PUBLISHED','RETIRED')`
- `state='DRAFT' OR (approved_by IS NOT NULL AND approved_by <> created_by AND published_at IS NOT NULL)`
**Indexes (in addition to PK/unique):**
- created_by
- approved_by

## assessments (marks)
Components such as internal, practical, end semester; no arbitrary defaults
**PK:** id; **Unique:** tenant_id,scheme_id,code; tenant_id,id,subject_offering_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| scheme_id | uuid | no | — | scheme id |
| subject_offering_id | uuid | no | — | subject offering id |
| code | text | no | — | code |
| title | text | no | — | title |
| max_score | numeric(8,2) | no | — | max score |
| weight_pct | numeric(5,2) | no | — | weight pct |
| required | boolean | no | true | required |
| assessment_on | date | yes | — | assessment on |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, scheme_id, subject_offering_id) → assessment_schemes(tenant_id, id, subject_offering_id)
**Checks:**
- `max_score > 0`
- `weight_pct >= 0 AND weight_pct <= 100`
**Indexes (in addition to PK/unique):**
- tenant_id,scheme_id,subject_offering_id

## mark_entries (marks)
Append-only drafts and published revisions; students see only published
**PK:** id; **Unique:** tenant_id,assessment_id,subject_enrollment_id,revision; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| assessment_id | uuid | no | — | assessment id |
| subject_offering_id | uuid | no | — | subject offering id |
| subject_enrollment_id | uuid | no | — | subject enrollment id |
| revision | integer | no | — | revision |
| score | numeric(8,2) | yes | — | score |
| mark_state | text | no | — | mark state |
| publication_state | text | no | — | publication state |
| recorded_by | uuid | no | — | recorded by |
| published_by | uuid | yes | — | published by |
| published_at | timestamptz | yes | — | published at |
| reason | text | yes | — | reason |
| created_at | timestamptz | no | now() | created at |
| correction_id | uuid | yes | — | correction id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, assessment_id, subject_offering_id) → assessments(tenant_id, id, subject_offering_id)
- (tenant_id, subject_enrollment_id, subject_offering_id) → subject_enrollments(tenant_id, id, subject_offering_id)
- (recorded_by) → users(id)
- (published_by) → users(id)
- (tenant_id, correction_id) → correction_requests(tenant_id, id)
**Checks:**
- `revision >= 1`
- `mark_state IN ('SCORED','ABSENT','EXEMPT','MISSING')`
- `publication_state IN ('DRAFT','PUBLISHED')`
- `(mark_state='SCORED' AND score IS NOT NULL AND score>=0) OR (mark_state<>'SCORED' AND score IS NULL)`
- `publication_state='DRAFT' OR (published_by IS NOT NULL AND published_by<>recorded_by AND published_at IS NOT NULL)`
**Indexes (in addition to PK/unique):**
- tenant_id,assessment_id,subject_offering_id
- tenant_id,subject_enrollment_id,subject_offering_id
- recorded_by
- published_by
- tenant_id,correction_id

## file_assets (coursework)
Private staged object lifecycle; no permanent public URL
**PK:** id; **Unique:** object_key; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| object_key | text | no | — | object key |
| sha256 | text | yes | — | sha256 |
| original_name | text | no | — | original name |
| media_type | text | yes | — | media type |
| size_bytes | bigint | yes | — | size bytes |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| created_at | timestamptz | no | now() | created at |
| expires_at | timestamptz | yes | — | expires at |
| scanned_at | timestamptz | yes | — | scanned at |
| intent_type | text | no | — | intent type |
| intent_resource_id | uuid | no | — | intent resource id |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (created_by) → users(id)
**Checks:**
- `state IN ('STAGED','SCANNING','CLEAN','REJECTED','DELETED')`
- `size_bytes IS NULL OR size_bytes>=0`
- `state<>'CLEAN' OR (sha256 IS NOT NULL AND media_type IS NOT NULL AND size_bytes IS NOT NULL AND scanned_at IS NOT NULL)`
- `intent_type IN ('TASK','SUBMISSION','IMPORT','EXCEPTION','FORWARD_RECEIPT','EXPORT')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- created_by

## tasks (coursework)
Stable assignment/clearance requirement
**PK:** id; **Unique:** tenant_id,id; tenant_id,id,subject_offering_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id) → subject_offerings(tenant_id, id)
- (created_by) → users(id)
**Checks:**
- `state IN ('DRAFT','PUBLISHED','RETIRED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,subject_offering_id
- created_by

## task_versions (coursework)
Immutable task content and deadline version
**PK:** id; **Unique:** tenant_id,task_id,revision; tenant_id,id; tenant_id,id,task_id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| task_id | uuid | no | — | task id |
| revision | integer | no | — | revision |
| title | text | no | — | title |
| instructions | text | no | — | instructions |
| required | boolean | no | — | required |
| kind | text | no | — | kind |
| opens_at | timestamptz | no | — | opens at |
| due_at | timestamptz | no | — | due at |
| allow_resubmission | boolean | no | — | allow resubmission |
| published_at | timestamptz | yes | — | published at |
| created_by | uuid | no | — | created by |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, task_id) → tasks(tenant_id, id)
- (created_by) → users(id)
**Checks:**
- `revision >= 1`
- `due_at > opens_at`
- `kind IN ('FILE','PHYSICAL')`
**Indexes (in addition to PK/unique):**
- created_by

## task_files (coursework)
Instruction attachments
**PK:** id; **Unique:** tenant_id,task_version_id,file_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| task_version_id | uuid | no | — | task version id |
| file_id | uuid | no | — | file id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, task_version_id) → task_versions(tenant_id, id)
- (tenant_id, file_id) → file_assets(tenant_id, id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,file_id

## task_extensions (coursework)
Per student approved deadline extension history
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| task_id | uuid | no | — | task id |
| subject_offering_id | uuid | no | — | subject offering id |
| subject_enrollment_id | uuid | no | — | subject enrollment id |
| extended_due_at | timestamptz | no | — | extended due at |
| reason | text | no | — | reason |
| approved_by | uuid | no | — | approved by |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, task_id, subject_offering_id) → tasks(tenant_id, id, subject_offering_id)
- (tenant_id, subject_enrollment_id, subject_offering_id) → subject_enrollments(tenant_id, id, subject_offering_id)
- (approved_by) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,task_id,subject_offering_id
- tenant_id,subject_enrollment_id,subject_offering_id
- approved_by

## submission_attempts (coursework)
Immutable submission attempts; physical verification recorded separately from file
**PK:** id; **Unique:** tenant_id,task_id,subject_enrollment_id,attempt_no; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| task_id | uuid | no | — | task id |
| task_version_id | uuid | no | — | task version id |
| subject_offering_id | uuid | no | — | subject offering id |
| subject_enrollment_id | uuid | no | — | subject enrollment id |
| attempt_no | integer | no | — | attempt no |
| submitted_by | uuid | no | — | submitted by |
| submitted_at | timestamptz | no | now() | submitted at |
| kind | text | no | — | kind |
| physical_receipt | text | yes | — | physical receipt |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, task_id, subject_offering_id) → tasks(tenant_id, id, subject_offering_id)
- (tenant_id, task_version_id, task_id) → task_versions(tenant_id, id, task_id)
- (tenant_id, subject_enrollment_id, subject_offering_id) → subject_enrollments(tenant_id, id, subject_offering_id)
- (submitted_by) → users(id)
**Checks:**
- `attempt_no >= 1`
- `kind IN ('FILE','PHYSICAL')`
**Indexes (in addition to PK/unique):**
- tenant_id,task_id,subject_offering_id
- tenant_id,task_version_id,task_id
- tenant_id,subject_enrollment_id,subject_offering_id
- submitted_by

## submission_files (coursework)
Attempt to clean attachment link immutable
**PK:** id; **Unique:** tenant_id,attempt_id,file_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| attempt_id | uuid | no | — | attempt id |
| file_id | uuid | no | — | file id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, attempt_id) → submission_attempts(tenant_id, id)
- (tenant_id, file_id) → file_assets(tenant_id, id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,file_id

## submission_reviews (coursework)
Append-only accept/return/physical verification for exact attempt
**PK:** id; **Unique:** tenant_id,attempt_id,revision; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| attempt_id | uuid | no | — | attempt id |
| revision | integer | no | — | revision |
| reviewed_by | uuid | no | — | reviewed by |
| decision | text | no | — | decision |
| feedback | text | yes | — | feedback |
| reviewed_at | timestamptz | no | now() | reviewed at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, attempt_id) → submission_attempts(tenant_id, id)
- (reviewed_by) → users(id)
**Checks:**
- `revision >= 1`
- `decision IN ('ACCEPTED','RETURNED','REJECTED')`
**Indexes (in addition to PK/unique):**
- reviewed_by

## clearance_policies (clearance)
Versioned rule including optional marks and authorized exceptions
**PK:** id; **Unique:** tenant_id,program_id,revision; tenant_id,id,program_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| program_id | uuid | no | — | program id |
| attendance_policy_id | uuid | no | — | attendance policy id |
| revision | integer | no | — | revision |
| requires_marks | boolean | no | — | requires marks |
| min_marks_pct | numeric(5,2) | yes | — | min marks pct |
| allow_exceptions | boolean | no | — | allow exceptions |
| state | text | no | — | state |
| created_by | uuid | no | — | created by |
| approved_by | uuid | yes | — | approved by |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, program_id) → program_offerings(tenant_id, id)
- (tenant_id, attendance_policy_id, program_id) → attendance_policies(tenant_id, id, program_id)
- (created_by) → users(id)
- (approved_by) → users(id)
**Checks:**
- `state IN ('DRAFT','PUBLISHED','RETIRED')`
- `state='DRAFT' OR (approved_by IS NOT NULL AND approved_by<>created_by)`
- `(requires_marks AND min_marks_pct BETWEEN 0 AND 100 AND min_marks_pct IS NOT NULL) OR (NOT requires_marks AND min_marks_pct IS NULL)`
**Indexes (in addition to PK/unique):**
- tenant_id,attendance_policy_id,program_id
- created_by
- approved_by

## exam_cycles (clearance)
A particular exam clearance cycle for semester/annual term
**PK:** id; **Unique:** tenant_id,cohort_term_id,label; tenant_id,id,cohort_term_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| cohort_term_id | uuid | no | — | cohort term id |
| program_id | uuid | no | — | program id |
| policy_id | uuid | no | — | policy id |
| label | text | no | — | label |
| opens_at | timestamptz | no | — | opens at |
| closes_at | timestamptz | no | — | closes at |
| state | text | no | — | state |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, cohort_term_id, program_id) → cohort_terms(tenant_id, id, program_id)
- (tenant_id, policy_id, program_id) → clearance_policies(tenant_id, id, program_id)
**Checks:**
- `closes_at > opens_at`
- `state IN ('DRAFT','OPEN','CLOSED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,cohort_term_id,program_id
- tenant_id,policy_id,program_id

## exam_cases (clearance)
Per-student case; approvals append and version instead of delete
**PK:** id; **Unique:** tenant_id,exam_cycle_id,section_enrollment_id; tenant_id,id,section_enrollment_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| exam_cycle_id | uuid | no | — | exam cycle id |
| cohort_term_id | uuid | no | — | cohort term id |
| section_enrollment_id | uuid | no | — | section enrollment id |
| state | text | no | — | state |
| version | integer | no | 1 | version |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, exam_cycle_id, cohort_term_id) → exam_cycles(tenant_id, id, cohort_term_id)
- (tenant_id, section_enrollment_id, cohort_term_id) → section_enrollments(tenant_id, id, cohort_term_id)
**Checks:**
- `state IN ('OPEN','BLOCKED','READY','APPROVED','FORWARDED','REOPENED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,exam_cycle_id,cohort_term_id
- tenant_id,section_enrollment_id,cohort_term_id

## case_requirements (clearance)
Applicable subject snapshot; student and subject scope guaranteed
**PK:** id; **Unique:** tenant_id,case_id,subject_enrollment_id; tenant_id,id; tenant_id,id,case_id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| case_id | uuid | no | — | case id |
| section_enrollment_id | uuid | no | — | section enrollment id |
| subject_enrollment_id | uuid | no | — | subject enrollment id |
| required | boolean | no | — | required |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, case_id, section_enrollment_id) → exam_cases(tenant_id, id, section_enrollment_id)
- (tenant_id, subject_enrollment_id, section_enrollment_id) → subject_enrollments(tenant_id, id, section_enrollment_id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,case_id,section_enrollment_id
- tenant_id,subject_enrollment_id,section_enrollment_id

## subject_signoffs (clearance)
Append-only faculty signoff/revoke decision; exact assignment checked in service
**PK:** id; **Unique:** tenant_id,requirement_id,revision; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| requirement_id | uuid | no | — | requirement id |
| revision | integer | no | — | revision |
| actor_id | uuid | no | — | actor id |
| decision | text | no | — | decision |
| reason | text | yes | — | reason |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, requirement_id) → case_requirements(tenant_id, id)
- (actor_id) → users(id)
**Checks:**
- `revision >= 1`
- `decision IN ('SIGNED','REVOKED')`
**Indexes (in addition to PK/unique):**
- actor_id

## case_exceptions (clearance)
Exception request and independent review; cannot waive unspecified gates
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| case_id | uuid | no | — | case id |
| requirement_id | uuid | yes | — | requirement id |
| requested_by | uuid | no | — | requested by |
| reviewed_by | uuid | yes | — | reviewed by |
| state | text | no | — | state |
| gate | text | no | — | gate |
| reason | text | no | — | reason |
| evidence_file_id | uuid | yes | — | evidence file id |
| created_at | timestamptz | no | now() | created at |
| reviewed_at | timestamptz | yes | — | reviewed at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, case_id) → exam_cases(tenant_id, id)
- (tenant_id, requirement_id, case_id) → case_requirements(tenant_id, id, case_id)
- (tenant_id, evidence_file_id) → file_assets(tenant_id, id)
- (requested_by) → users(id)
- (reviewed_by) → users(id)
**Checks:**
- `state IN ('PENDING','APPROVED','REJECTED','REVOKED')`
- `gate IN ('ATTENDANCE','MARKS','TASK','OTHER')`
- `reviewed_by IS NULL OR reviewed_by<>requested_by`
- `state NOT IN ('APPROVED','REJECTED') OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,case_id
- tenant_id,requirement_id,case_id
- tenant_id,evidence_file_id
- requested_by
- reviewed_by

## clearance_decisions (clearance)
Immutable computed readiness and approval/correction snapshots with exact rule/inputs
**PK:** id; **Unique:** tenant_id,case_id,revision; tenant_id,document_ref; tenant_id,id,case_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| case_id | uuid | no | — | case id |
| revision | integer | no | — | revision |
| decision | text | no | — | decision |
| actor_id | uuid | no | — | actor id |
| policy_id | uuid | no | — | policy id |
| snapshot | jsonb | no | — | snapshot |
| snapshot_hash | text | no | — | snapshot hash |
| reason | text | yes | — | reason |
| document_ref | text | yes | — | document ref |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, case_id) → exam_cases(tenant_id, id)
- (tenant_id, policy_id) → clearance_policies(tenant_id, id)
- (actor_id) → users(id)
**Checks:**
- `revision>=1`
- `decision IN ('BLOCKED','READY','APPROVED','REOPENED','SUPERSEDED')`
- `decision<>'APPROVED' OR document_ref IS NOT NULL`
**Indexes (in addition to PK/unique):**
- tenant_id,policy_id
- actor_id

## forwarding_events (clearance)
Manual forwarding receipt tied to exact approved decision
**PK:** id; **Unique:** tenant_id,decision_id; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| case_id | uuid | no | — | case id |
| decision_id | uuid | no | — | decision id |
| actor_id | uuid | no | — | actor id |
| reference | text | no | — | reference |
| receipt_file_id | uuid | yes | — | receipt file id |
| forwarded_at | timestamptz | no | — | forwarded at |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, decision_id, case_id) → clearance_decisions(tenant_id, id, case_id)
- (tenant_id, receipt_file_id) → file_assets(tenant_id, id)
- (actor_id) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,decision_id,case_id
- tenant_id,receipt_file_id
- actor_id

## correction_requests (clearance)
Typed correction targets exactly one; independent review and append revision
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| attendance_entry_id | uuid | yes | — | attendance entry id |
| mark_entry_id | uuid | yes | — | mark entry id |
| case_id | uuid | yes | — | case id |
| member_id | uuid | yes | — | member id |
| requested_by | uuid | no | — | requested by |
| reviewed_by | uuid | yes | — | reviewed by |
| reason | text | no | — | reason |
| state | text | no | — | state |
| reviewed_at | timestamptz | yes | — | reviewed at |
| created_at | timestamptz | no | now() | created at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, attendance_entry_id) → attendance_entries(tenant_id, id)
- (tenant_id, mark_entry_id) → mark_entries(tenant_id, id)
- (tenant_id, case_id) → exam_cases(tenant_id, id)
- (tenant_id, member_id) → members(tenant_id, id)
- (requested_by) → users(id)
- (reviewed_by) → users(id)
**Checks:**
- `num_nonnulls(attendance_entry_id,mark_entry_id,case_id,member_id)=1`
- `state IN ('PENDING','APPROVED','REJECTED')`
- `reviewed_by IS NULL OR reviewed_by<>requested_by`
- `state='PENDING' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,attendance_entry_id
- tenant_id,mark_entry_id
- tenant_id,case_id
- tenant_id,member_id
- requested_by
- reviewed_by

## tenant_config_versions (operations)
Versioned non-relational tenant settings (retention, limits, locale); no auth policy here
**PK:** id; **Unique:** tenant_id,revision; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| revision | integer | no | — | revision |
| state | text | no | — | state |
| config | jsonb | no | — | config |
| created_by | uuid | no | — | created by |
| approved_by | uuid | yes | — | approved by |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (created_by) → users(id)
- (approved_by) → users(id)
**Checks:**
- `state IN ('DRAFT','ACTIVE','RETIRED')`
- `state='DRAFT' OR (approved_by IS NOT NULL AND approved_by<>created_by)`
**Indexes (in addition to PK/unique):**
- created_by
- approved_by

## import_jobs (operations)
Roster import staging, preview and approved commit
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| requested_by | uuid | no | — | requested by |
| state | text | no | — | state |
| source_file_id | uuid | no | — | source file id |
| approved_by | uuid | yes | — | approved by |
| created_at | timestamptz | no | now() | created at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (requested_by) → users(id)
- (approved_by) → users(id)
- (tenant_id, source_file_id) → file_assets(tenant_id, id)
**Checks:**
- `state IN ('STAGED','VALIDATED','REJECTED','COMMITTED')`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- requested_by
- approved_by
- tenant_id,source_file_id

## import_rows (operations)
Restricted roster staging row with explicit validation
**PK:** id; **Unique:** tenant_id,job_id,row_number; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| job_id | uuid | no | — | job id |
| row_number | integer | no | — | row number |
| payload | jsonb | no | — | payload |
| validation_errors | jsonb | no | — | validation errors |
| state | text | no | — | state |
| result_member_id | uuid | yes | — | result member id |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, job_id) → import_jobs(tenant_id, id)
- (tenant_id, result_member_id) → members(tenant_id, id)
**Checks:**
- `state IN ('PENDING','VALID','INVALID','COMMITTED')`
**Indexes (in addition to PK/unique):**
- tenant_id,result_member_id

## audit_events (operations)
Append-only minimal delta; no credential/file contents
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| actor_id | uuid | no | — | actor id |
| grant_id | uuid | no | — | grant id |
| action | text | no | — | action |
| resource_type | text | no | — | resource type |
| resource_id | uuid | yes | — | resource id |
| request_id | text | no | — | request id |
| before_patch | jsonb | yes | — | before patch |
| after_patch | jsonb | yes | — | after patch |
| reason | text | yes | — | reason |
| result | text | no | — | result |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (actor_id) → users(id)
- (grant_id) → role_grants(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,created_at,id
- actor_id
- grant_id

## platform_audit_events (identity)
Append-only control-plane metadata; no unrestricted student row dumps
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| actor_id | uuid | no | — | actor id |
| action | text | no | — | action |
| resource_ref | text | no | — | resource ref |
| request_id | text | no | — | request id |
| details | jsonb | no | — | details |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (actor_id) → users(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- actor_id

## idempotency_keys (operations)
Transactional request dedupe; no sensitive response cache
**PK:** id; **Unique:** tenant_id,actor_id,grant_id,route,key; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| actor_id | uuid | no | — | actor id |
| grant_id | uuid | no | — | grant id |
| route | text | no | — | route |
| key | text | no | — | key |
| request_hash | text | no | — | request hash |
| response_status | integer | no | — | response status |
| result_ref | text | no | — | result ref |
| expires_at | timestamptz | no | — | expires at |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (actor_id) → users(id)
- (grant_id) → role_grants(id)
**Checks:**
**Indexes (in addition to PK/unique):**
- actor_id
- grant_id

## outbox_events (operations)
Transactional asynchronous delivery and lease
**PK:** id; **Unique:** tenant_id,event_type,aggregate_id,aggregate_version; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| event_type | text | no | — | event type |
| aggregate_id | uuid | no | — | aggregate id |
| aggregate_version | integer | no | — | aggregate version |
| payload | jsonb | no | — | payload |
| state | text | no | — | state |
| attempt_count | integer | no | 0 | attempt count |
| available_at | timestamptz | no | now() | available at |
| lease_until | timestamptz | yes | — | lease until |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
**Checks:**
- `attempt_count>=0`
- `state IN ('PENDING','LEASED','SENT','DEAD')`
**Indexes (in addition to PK/unique):**
- tenant_id,state,available_at,id

## notifications (operations)
In-app recipient notification, only scoped recipient
**PK:** id; **Unique:** tenant_id,recipient_member_id,event_id,template_key; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| recipient_member_id | uuid | no | — | recipient member id |
| event_id | uuid | no | — | event id |
| template_key | text | no | — | template key |
| resource_ref | text | no | — | resource ref |
| read_at | timestamptz | yes | — | read at |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, recipient_member_id) → members(tenant_id, id)
- (tenant_id, event_id) → outbox_events(tenant_id, id)
**Checks:**
**Indexes (in addition to PK/unique):**
- tenant_id,event_id

## notification_preferences (operations)
Member opt-in/out nonessential channel
**PK:** id; **Unique:** tenant_id,recipient_member_id,channel,event_type; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| recipient_member_id | uuid | no | — | recipient member id |
| channel | text | no | — | channel |
| event_type | text | no | — | event type |
| enabled | boolean | no | — | enabled |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, recipient_member_id) → members(tenant_id, id)
**Checks:**
- `channel IN ('IN_APP','EMAIL')`
**Indexes (in addition to PK/unique):**

## notification_deliveries (operations)
Append-only delivery outcomes
**PK:** id; **Unique:** tenant_id,notification_id,channel,attempt_no; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** True
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| notification_id | uuid | no | — | notification id |
| channel | text | no | — | channel |
| attempt_no | integer | no | — | attempt no |
| state | text | no | — | state |
| provider_ref | text | yes | — | provider ref |
| error_code | text | yes | — | error code |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, notification_id) → notifications(tenant_id, id)
**Checks:**
- `attempt_no>=1`
- `channel IN ('IN_APP','EMAIL')`
- `state IN ('SENT','FAILED','SUPPRESSED')`
**Indexes (in addition to PK/unique):**

## export_jobs (operations)
Approved scoped report artifact, expiring output; analytics are views not shadow grade tables
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| actor_id | uuid | no | — | actor id |
| grant_id | uuid | no | — | grant id |
| report_kind | text | no | — | report kind |
| scope_filter | jsonb | no | — | scope filter |
| state | text | no | — | state |
| file_id | uuid | yes | — | file id |
| expires_at | timestamptz | no | — | expires at |
| created_at | timestamptz | no | now() | created at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (actor_id) → users(id)
- (grant_id) → role_grants(id)
- (tenant_id, file_id) → file_assets(tenant_id, id)
**Checks:**
- `state IN ('QUEUED','RUNNING','READY','FAILED','EXPIRED')`
**Indexes (in addition to PK/unique):**
- actor_id
- grant_id
- tenant_id,file_id

## migration_runs (migration)
Offline migration/reconciliation metadata; never auto enroll
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| source_hash | text | no | — | source hash |
| state | text | no | — | state |
| counts | jsonb | no | — | counts |
| started_at | timestamptz | no | now() | started at |
| completed_at | timestamptz | yes | — | completed at |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
**Checks:**
**Indexes (in addition to PK/unique):**

## migration_crosswalk (migration)
Immutable legacy type/id to proposed entity id; unresolved no target
**PK:** id; **Unique:** run_id,legacy_table,legacy_key; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| run_id | uuid | no | — | run id |
| legacy_table | text | no | — | legacy table |
| legacy_key | text | no | — | legacy key |
| target_table | text | yes | — | target table |
| target_id | uuid | yes | — | target id |
| state | text | no | — | state |
| row_hash | text | no | — | row hash |
| reason | text | yes | — | reason |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (run_id) → migration_runs(id)
**Checks:**
- `state IN ('MAPPED','QUARANTINED','ARCHIVED')`
- `state<>'MAPPED' OR (target_table IS NOT NULL AND target_id IS NOT NULL)`
**Indexes (in addition to PK/unique):**

## governance_requests (identity)
Independent activation or scoped grant proposal; typed payload validated by control plane
**PK:** id; **Unique:** none; **RLS:** restricted role grants; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| kind | text | no | — | kind |
| requested_by | uuid | no | — | requested by |
| reviewed_by | uuid | yes | — | reviewed by |
| target_tenant_id | uuid | yes | — | target tenant id |
| target_university_id | uuid | yes | — | target university id |
| proposal | jsonb | no | — | proposal |
| state | text | no | — | state |
| reason | text | no | — | reason |
| created_at | timestamptz | no | now() | created at |
| reviewed_at | timestamptz | yes | — | reviewed at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (requested_by) → users(id)
- (reviewed_by) → users(id)
- (target_tenant_id) → colleges(id)
- (target_university_id) → universities(id)
**Checks:**
- `kind IN ('ACTIVATE','GRANT')`
- `state IN ('PENDING','APPROVED','REJECTED')`
- `reviewed_by IS NULL OR reviewed_by<>requested_by`
- `state='PENDING' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- requested_by
- reviewed_by
- target_tenant_id
- target_university_id

## mapping_subject_proposals (academic)
Manual coordinator subject draft; independent review maps to confirmed curriculum subject before publication
**PK:** id; **Unique:** tenant_id,mapping_id,code; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| mapping_id | uuid | no | — | mapping id |
| code | text | no | — | code |
| title | text | no | — | title |
| kind | text | no | — | kind |
| requirement | text | no | — | requirement |
| credits | numeric(6,2) | yes | — | credits |
| confirmed_curriculum_subject_id | uuid | yes | — | confirmed curriculum subject id |
| state | text | no | — | state |
| review_reason | text | yes | — | review reason |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, mapping_id) → mapping_versions(tenant_id, id)
- (tenant_id, confirmed_curriculum_subject_id) → curriculum_subjects(tenant_id, id)
**Checks:**
- `kind IN ('THEORY','PRACTICAL','PROJECT','OTHER')`
- `requirement IN ('MANDATORY','ELECTIVE','OPTIONAL')`
- `state IN ('PROPOSED','CONFIRMED','REJECTED')`
- `state<>'CONFIRMED' OR confirmed_curriculum_subject_id IS NOT NULL`
- `credits IS NULL OR credits>=0`
**Indexes (in addition to PK/unique):**
- tenant_id,confirmed_curriculum_subject_id

## mapping_teacher_proposals (academic)
Teacher proposal for manual subject; materialize dated teaching assignment only on publish
**PK:** id; **Unique:** tenant_id,subject_proposal_id,faculty_id,starts_on; tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_proposal_id | uuid | no | — | subject proposal id |
| faculty_id | uuid | no | — | faculty id |
| assignment_kind | text | no | — | assignment kind |
| starts_on | date | no | — | starts on |
| ends_on | date | yes | — | ends on |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_proposal_id) → mapping_subject_proposals(tenant_id, id)
- (tenant_id, faculty_id) → faculty_profiles(tenant_id, id)
**Checks:**
- `assignment_kind IN ('PRIMARY','CO_TEACHER')`
- `ends_on IS NULL OR ends_on>=starts_on`
**Indexes (in addition to PK/unique):**
- tenant_id,faculty_id

## teacher_change_requests (academic)
Prospective dated teacher replacement proposal; no historical identity overwrite
**PK:** id; **Unique:** tenant_id,id; **RLS:** tenant fence; **immutable runtime:** False
| Column | SQL type | Nullable | Default | Meaning |
|---|---|---|---|---|
| id | uuid | no | gen_random_uuid() | stable internal identifier |
| tenant_id | uuid | no | — | activated college tenant identifier |
| subject_offering_id | uuid | no | — | subject offering id |
| faculty_id | uuid | no | — | faculty id |
| replaces_assignment_id | uuid | yes | — | replaces assignment id |
| assignment_kind | text | no | — | assignment kind |
| starts_on | date | no | — | starts on |
| ends_on | date | yes | — | ends on |
| requested_by | uuid | no | — | requested by |
| reviewed_by | uuid | yes | — | reviewed by |
| reason | text | no | — | reason |
| state | text | no | — | state |
| created_at | timestamptz | no | now() | created at |
| version | integer | no | 1 | version |
**Foreign keys (many-to-one unless local unique; nullable may have no parent):**
- (tenant_id) → tenants(id)
- (tenant_id, subject_offering_id) → subject_offerings(tenant_id, id)
- (tenant_id, faculty_id) → faculty_profiles(tenant_id, id)
- (tenant_id, replaces_assignment_id, subject_offering_id) → teaching_assignments(tenant_id, id, subject_offering_id)
- (requested_by) → users(id)
- (reviewed_by) → users(id)
**Checks:**
- `assignment_kind IN ('PRIMARY','CO_TEACHER')`
- `ends_on IS NULL OR ends_on>=starts_on`
- `state IN ('PENDING','APPROVED','REJECTED')`
- `reviewed_by IS NULL OR reviewed_by<>requested_by`
- `state='PENDING' OR reviewed_by IS NOT NULL`
- `version >= 1`
**Indexes (in addition to PK/unique):**
- tenant_id,subject_offering_id
- tenant_id,faculty_id
- tenant_id,replaces_assignment_id,subject_offering_id
- requested_by
- reviewed_by

## SQL-only partial unique indexes
- one_live_mapping: mapping_versions(tenant_id,section_id) where state = 'PUBLISHED'
- one_live_section: section_enrollments(tenant_id,enrollment_id,cohort_term_id) where state = 'ACTIVE' AND ends_on IS NULL
- one_live_program_enrollment: enrollments(tenant_id,student_id,cohort_id) where state='ACTIVE' AND ended_on IS NULL
- one_live_config: tenant_config_versions(tenant_id) where state='ACTIVE'
