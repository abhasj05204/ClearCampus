BEGIN;

CREATE INDEX ix_college_groups_1 ON college_groups (source_id);

CREATE INDEX ix_districts_1 ON districts (state_id);

CREATE INDEX ix_colleges_1 ON colleges (group_id);

CREATE INDEX ix_colleges_2 ON colleges (district_id);

CREATE INDEX ix_colleges_3 ON colleges (source_id);

CREATE INDEX ix_colleges_4 ON colleges (establishment_address_source_id);

CREATE INDEX ix_colleges_5 ON colleges (dte_identity_source_id);

CREATE INDEX ix_universities_1 ON universities (district_id);

CREATE INDEX ix_universities_2 ON universities (source_id);

CREATE INDEX ix_universities_3 ON universities (recognition_source_id);

CREATE INDEX ix_college_affiliations_1 ON college_affiliations (college_id);

CREATE INDEX ix_college_affiliations_2 ON college_affiliations (university_id);

CREATE INDEX ix_college_affiliations_3 ON college_affiliations (source_id);

CREATE INDEX ix_departments_1 ON departments (college_id);

CREATE INDEX ix_departments_2 ON departments (source_id);

CREATE INDEX ix_institution_relationships_1 ON institution_relationships (college_id);

CREATE INDEX ix_institution_relationships_2 ON institution_relationships (university_id);

CREATE INDEX ix_institution_relationships_3 ON institution_relationships (parent_college_id);

CREATE INDEX ix_institution_relationships_4 ON institution_relationships (source_id);

CREATE INDEX ix_college_programs_1 ON college_programs (college_id);

CREATE INDEX ix_college_programs_2 ON college_programs (university_id);

CREATE INDEX ix_college_programs_3 ON college_programs (affiliation_id);

CREATE INDEX ix_college_programs_4 ON college_programs (course_id);

CREATE INDEX ix_college_programs_5 ON college_programs (department_id);

CREATE INDEX ix_college_programs_6 ON college_programs (specialization_id);

CREATE INDEX ix_college_programs_7 ON college_programs (source_id);

CREATE INDEX ix_college_programs_8 ON college_programs (affiliation_id, college_id, university_id);

CREATE INDEX ix_college_programs_9 ON college_programs (department_id, college_id);

CREATE INDEX ix_catalog_releases_1 ON catalog_releases (approved_by);

CREATE INDEX ix_catalog_review_events_1 ON catalog_review_events (item_id);

CREATE INDEX ix_catalog_review_events_2 ON catalog_review_events (actor_id);

CREATE INDEX ix_identities_1 ON identities (user_id);

CREATE INDEX ix_sessions_1 ON sessions (user_id);

CREATE INDEX ix_tenants_1 ON tenants (activated_by);

CREATE INDEX ix_members_1 ON members (user_id);

CREATE INDEX ix_role_permissions_1 ON role_permissions (permission_code);

CREATE INDEX ix_role_grants_1 ON role_grants (user_id);

CREATE INDEX ix_role_grants_2 ON role_grants (granted_by);

CREATE INDEX ix_role_grants_3 ON role_grants (approved_by);

CREATE INDEX ix_role_grants_4 ON role_grants (role_code);

CREATE INDEX ix_role_grants_5 ON role_grants (tenant_id);

CREATE INDEX ix_role_grants_6 ON role_grants (university_id);

CREATE INDEX ix_role_grants_7 ON role_grants (tenant_id, user_id);

CREATE INDEX ix_role_grants_8 ON role_grants (tenant_id, department_id);

CREATE INDEX ix_role_grants_9 ON role_grants (tenant_id, section_id);

CREATE INDEX ix_grant_permissions_1 ON grant_permissions (grant_id, role_code);

CREATE INDEX ix_grant_permissions_2 ON grant_permissions (role_code, permission_code);

CREATE INDEX ix_invitations_1 ON invitations (tenant_id);

CREATE INDEX ix_invitations_2 ON invitations (requested_role);

CREATE INDEX ix_invitations_3 ON invitations (issued_by);

CREATE INDEX ix_invitations_4 ON invitations (claimed_by);

CREATE INDEX ix_break_glass_requests_1 ON break_glass_requests (requester_id);

CREATE INDEX ix_break_glass_requests_2 ON break_glass_requests (reviewer_id);

CREATE INDEX ix_break_glass_requests_3 ON break_glass_requests (tenant_id);

CREATE INDEX ix_academic_departments_1 ON academic_departments (catalog_department_id, tenant_id);

CREATE INDEX ix_faculty_profiles_1 ON faculty_profiles (tenant_id, department_id);

CREATE INDEX ix_program_offerings_1 ON program_offerings (catalog_program_id, tenant_id);

CREATE INDEX ix_program_offerings_2 ON program_offerings (tenant_id, department_id);

CREATE INDEX ix_program_offerings_3 ON program_offerings (confirmed_by);

CREATE INDEX ix_cohorts_1 ON cohorts (tenant_id, admission_session_id);

CREATE INDEX ix_curriculum_versions_1 ON curriculum_versions (created_by);

CREATE INDEX ix_curriculum_versions_2 ON curriculum_versions (approved_by);

CREATE INDEX ix_subjects_1 ON subjects (tenant_id, department_id);

CREATE INDEX ix_curriculum_subjects_1 ON curriculum_subjects (tenant_id, subject_id);

CREATE INDEX ix_cohort_terms_1 ON cohort_terms (tenant_id, cohort_id, program_id);

CREATE INDEX ix_cohort_terms_2 ON cohort_terms (tenant_id, curriculum_id, program_id);

CREATE INDEX ix_cohort_terms_3 ON cohort_terms (tenant_id, session_id);

CREATE INDEX ix_sections_1 ON sections (tenant_id, cohort_term_id, cohort_id);

CREATE INDEX ix_enrollments_1 ON enrollments (tenant_id, student_id);

CREATE INDEX ix_enrollments_2 ON enrollments (tenant_id, cohort_id);

CREATE INDEX ix_enrollments_3 ON enrollments (tenant_id, previous_enrollment_id);

CREATE INDEX ix_section_enrollments_1 ON section_enrollments (tenant_id, enrollment_id, cohort_id);

CREATE INDEX ix_section_enrollments_2 ON section_enrollments (tenant_id, section_id, cohort_id, cohort_term_id);

CREATE INDEX ix_mapping_versions_1 ON mapping_versions (created_by);

CREATE INDEX ix_mapping_versions_2 ON mapping_versions (reviewed_by);

CREATE INDEX ix_subject_offerings_1 ON subject_offerings (tenant_id, mapping_id, section_id);

CREATE INDEX ix_subject_offerings_2 ON subject_offerings (tenant_id, curriculum_subject_id);

CREATE INDEX ix_teaching_assignments_1 ON teaching_assignments (tenant_id, faculty_id);

CREATE INDEX ix_subject_enrollments_1 ON subject_enrollments (tenant_id, subject_offering_id, section_id);

CREATE INDEX ix_subject_enrollments_2 ON subject_enrollments (tenant_id, section_enrollment_id, section_id);

CREATE INDEX ix_attendance_policies_1 ON attendance_policies (created_by);

CREATE INDEX ix_attendance_policies_2 ON attendance_policies (approved_by);

CREATE INDEX ix_attendance_registers_1 ON attendance_registers (tenant_id, policy_id);

CREATE INDEX ix_attendance_registers_2 ON attendance_registers (closed_by);

CREATE INDEX ix_attendance_periods_1 ON attendance_periods (tenant_id, register_id, subject_offering_id);

CREATE INDEX ix_attendance_entries_1 ON attendance_entries (tenant_id, period_id, subject_offering_id);

CREATE INDEX ix_attendance_entries_2 ON attendance_entries (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_attendance_entries_3 ON attendance_entries (recorded_by);

CREATE INDEX ix_attendance_entries_4 ON attendance_entries (tenant_id, correction_id);

CREATE INDEX ix_assessment_schemes_1 ON assessment_schemes (created_by);

CREATE INDEX ix_assessment_schemes_2 ON assessment_schemes (approved_by);

CREATE INDEX ix_assessments_1 ON assessments (tenant_id, scheme_id, subject_offering_id);

CREATE INDEX ix_mark_entries_1 ON mark_entries (tenant_id, assessment_id, subject_offering_id);

CREATE INDEX ix_mark_entries_2 ON mark_entries (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_mark_entries_3 ON mark_entries (recorded_by);

CREATE INDEX ix_mark_entries_4 ON mark_entries (published_by);

CREATE INDEX ix_mark_entries_5 ON mark_entries (tenant_id, correction_id);

CREATE INDEX ix_file_assets_1 ON file_assets (created_by);

CREATE INDEX ix_tasks_1 ON tasks (tenant_id, subject_offering_id);

CREATE INDEX ix_tasks_2 ON tasks (created_by);

CREATE INDEX ix_task_versions_1 ON task_versions (created_by);

CREATE INDEX ix_task_files_1 ON task_files (tenant_id, file_id);

CREATE INDEX ix_task_extensions_1 ON task_extensions (tenant_id, task_id, subject_offering_id);

CREATE INDEX ix_task_extensions_2 ON task_extensions (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_task_extensions_3 ON task_extensions (approved_by);

CREATE INDEX ix_submission_attempts_1 ON submission_attempts (tenant_id, task_id, subject_offering_id);

CREATE INDEX ix_submission_attempts_2 ON submission_attempts (tenant_id, task_version_id, task_id);

CREATE INDEX ix_submission_attempts_3 ON submission_attempts (tenant_id, subject_enrollment_id, subject_offering_id);

CREATE INDEX ix_submission_attempts_4 ON submission_attempts (submitted_by);

CREATE INDEX ix_submission_files_1 ON submission_files (tenant_id, file_id);

CREATE INDEX ix_submission_reviews_1 ON submission_reviews (reviewed_by);

CREATE INDEX ix_clearance_policies_1 ON clearance_policies (tenant_id, attendance_policy_id, program_id);

CREATE INDEX ix_clearance_policies_2 ON clearance_policies (created_by);

CREATE INDEX ix_clearance_policies_3 ON clearance_policies (approved_by);

CREATE INDEX ix_exam_cycles_1 ON exam_cycles (tenant_id, cohort_term_id, program_id);

CREATE INDEX ix_exam_cycles_2 ON exam_cycles (tenant_id, policy_id, program_id);

CREATE INDEX ix_exam_cases_1 ON exam_cases (tenant_id, exam_cycle_id, cohort_term_id);

CREATE INDEX ix_exam_cases_2 ON exam_cases (tenant_id, section_enrollment_id, cohort_term_id);

CREATE INDEX ix_case_requirements_1 ON case_requirements (tenant_id, case_id, section_enrollment_id);

CREATE INDEX ix_case_requirements_2 ON case_requirements (tenant_id, subject_enrollment_id, section_enrollment_id);

CREATE INDEX ix_subject_signoffs_1 ON subject_signoffs (actor_id);

CREATE INDEX ix_case_exceptions_1 ON case_exceptions (tenant_id, case_id);

CREATE INDEX ix_case_exceptions_2 ON case_exceptions (tenant_id, requirement_id, case_id);

CREATE INDEX ix_case_exceptions_3 ON case_exceptions (tenant_id, evidence_file_id);

CREATE INDEX ix_case_exceptions_4 ON case_exceptions (requested_by);

CREATE INDEX ix_case_exceptions_5 ON case_exceptions (reviewed_by);

CREATE INDEX ix_clearance_decisions_1 ON clearance_decisions (tenant_id, policy_id);

CREATE INDEX ix_clearance_decisions_2 ON clearance_decisions (actor_id);

CREATE INDEX ix_forwarding_events_1 ON forwarding_events (tenant_id, decision_id, case_id);

CREATE INDEX ix_forwarding_events_2 ON forwarding_events (tenant_id, receipt_file_id);

CREATE INDEX ix_forwarding_events_3 ON forwarding_events (actor_id);

CREATE INDEX ix_correction_requests_1 ON correction_requests (tenant_id, attendance_entry_id);

CREATE INDEX ix_correction_requests_2 ON correction_requests (tenant_id, mark_entry_id);

CREATE INDEX ix_correction_requests_3 ON correction_requests (tenant_id, case_id);

CREATE INDEX ix_correction_requests_4 ON correction_requests (tenant_id, member_id);

CREATE INDEX ix_correction_requests_5 ON correction_requests (requested_by);

CREATE INDEX ix_correction_requests_6 ON correction_requests (reviewed_by);

CREATE INDEX ix_tenant_config_versions_1 ON tenant_config_versions (created_by);

CREATE INDEX ix_tenant_config_versions_2 ON tenant_config_versions (approved_by);

CREATE INDEX ix_import_jobs_1 ON import_jobs (requested_by);

CREATE INDEX ix_import_jobs_2 ON import_jobs (approved_by);

CREATE INDEX ix_import_jobs_3 ON import_jobs (tenant_id, source_file_id);

CREATE INDEX ix_import_rows_1 ON import_rows (tenant_id, result_member_id);

CREATE INDEX ix_audit_events_1 ON audit_events (tenant_id, created_at, id);

CREATE INDEX ix_audit_events_2 ON audit_events (actor_id);

CREATE INDEX ix_audit_events_3 ON audit_events (grant_id);

CREATE INDEX ix_platform_audit_events_1 ON platform_audit_events (actor_id);

CREATE INDEX ix_idempotency_keys_1 ON idempotency_keys (actor_id);

CREATE INDEX ix_idempotency_keys_2 ON idempotency_keys (grant_id);

CREATE INDEX ix_outbox_events_1 ON outbox_events (tenant_id, state, available_at, id);

CREATE INDEX ix_notifications_1 ON notifications (tenant_id, event_id);

CREATE INDEX ix_export_jobs_1 ON export_jobs (actor_id);

CREATE INDEX ix_export_jobs_2 ON export_jobs (grant_id);

CREATE INDEX ix_export_jobs_3 ON export_jobs (tenant_id, file_id);

CREATE INDEX ix_governance_requests_1 ON governance_requests (requested_by);

CREATE INDEX ix_governance_requests_2 ON governance_requests (reviewed_by);

CREATE INDEX ix_governance_requests_3 ON governance_requests (target_tenant_id);

CREATE INDEX ix_governance_requests_4 ON governance_requests (target_university_id);

CREATE INDEX ix_mapping_subject_proposals_1 ON mapping_subject_proposals (tenant_id, confirmed_curriculum_subject_id);

CREATE INDEX ix_mapping_teacher_proposals_1 ON mapping_teacher_proposals (tenant_id, faculty_id);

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
