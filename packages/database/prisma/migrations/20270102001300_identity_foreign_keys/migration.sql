BEGIN;

ALTER TABLE identities ADD CONSTRAINT fk_identities_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE sessions ADD CONSTRAINT fk_sessions_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenants ADD CONSTRAINT fk_tenants_1 FOREIGN KEY (id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenants ADD CONSTRAINT fk_tenants_2 FOREIGN KEY (activated_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE members ADD CONSTRAINT fk_members_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE members ADD CONSTRAINT fk_members_2 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_1 FOREIGN KEY (role_code) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_2 FOREIGN KEY (permission_code) REFERENCES permissions (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_2 FOREIGN KEY (granted_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_4 FOREIGN KEY (role_code) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_5 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_6 FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_7 FOREIGN KEY (tenant_id, user_id) REFERENCES members (tenant_id, user_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_8 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE role_grants ADD CONSTRAINT fk_role_grants_9 FOREIGN KEY (tenant_id, section_id) REFERENCES sections (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE grant_permissions ADD CONSTRAINT fk_grant_permissions_1 FOREIGN KEY (grant_id, role_code) REFERENCES role_grants (id, role_code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE grant_permissions ADD CONSTRAINT fk_grant_permissions_2 FOREIGN KEY (role_code, permission_code) REFERENCES role_permissions (role_code, permission_code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_2 FOREIGN KEY (requested_role) REFERENCES roles (code) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_3 FOREIGN KEY (issued_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE invitations ADD CONSTRAINT fk_invitations_4 FOREIGN KEY (claimed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_1 FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_2 FOREIGN KEY (reviewer_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE break_glass_requests ADD CONSTRAINT fk_break_glass_requests_3 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE platform_audit_events ADD CONSTRAINT fk_platform_audit_events_1 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_1 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_2 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_3 FOREIGN KEY (target_tenant_id) REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE governance_requests ADD CONSTRAINT fk_governance_requests_4 FOREIGN KEY (target_university_id) REFERENCES universities (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
