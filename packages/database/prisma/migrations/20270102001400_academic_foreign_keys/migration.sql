BEGIN;

ALTER TABLE academic_departments ADD CONSTRAINT fk_academic_departments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE academic_departments ADD CONSTRAINT fk_academic_departments_2 FOREIGN KEY (catalog_department_id, tenant_id) REFERENCES departments (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_2 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE faculty_profiles ADD CONSTRAINT fk_faculty_profiles_3 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE student_profiles ADD CONSTRAINT fk_student_profiles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE student_profiles ADD CONSTRAINT fk_student_profiles_2 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_2 FOREIGN KEY (catalog_program_id, tenant_id) REFERENCES college_programs (id, college_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_3 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE program_offerings ADD CONSTRAINT fk_program_offerings_4 FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE academic_sessions ADD CONSTRAINT fk_academic_sessions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohorts ADD CONSTRAINT fk_cohorts_3 FOREIGN KEY (tenant_id, admission_session_id) REFERENCES academic_sessions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_versions ADD CONSTRAINT fk_curriculum_versions_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subjects ADD CONSTRAINT fk_subjects_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subjects ADD CONSTRAINT fk_subjects_2 FOREIGN KEY (tenant_id, department_id) REFERENCES academic_departments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_2 FOREIGN KEY (tenant_id, curriculum_id) REFERENCES curriculum_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE curriculum_subjects ADD CONSTRAINT fk_curriculum_subjects_3 FOREIGN KEY (tenant_id, subject_id) REFERENCES subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_2 FOREIGN KEY (tenant_id, cohort_id, program_id) REFERENCES cohorts (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_3 FOREIGN KEY (tenant_id, curriculum_id, program_id) REFERENCES curriculum_versions (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE cohort_terms ADD CONSTRAINT fk_cohort_terms_4 FOREIGN KEY (tenant_id, session_id) REFERENCES academic_sessions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE sections ADD CONSTRAINT fk_sections_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE sections ADD CONSTRAINT fk_sections_2 FOREIGN KEY (tenant_id, cohort_term_id, cohort_id) REFERENCES cohort_terms (tenant_id, id, cohort_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_2 FOREIGN KEY (tenant_id, student_id) REFERENCES student_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_3 FOREIGN KEY (tenant_id, cohort_id) REFERENCES cohorts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE enrollments ADD CONSTRAINT fk_enrollments_4 FOREIGN KEY (tenant_id, previous_enrollment_id) REFERENCES enrollments (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_2 FOREIGN KEY (tenant_id, enrollment_id, cohort_id) REFERENCES enrollments (tenant_id, id, cohort_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE section_enrollments ADD CONSTRAINT fk_section_enrollments_3 FOREIGN KEY (tenant_id, section_id, cohort_id, cohort_term_id) REFERENCES sections (tenant_id, id, cohort_id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_2 FOREIGN KEY (tenant_id, section_id) REFERENCES sections (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_versions ADD CONSTRAINT fk_mapping_versions_4 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_2 FOREIGN KEY (tenant_id, mapping_id, section_id) REFERENCES mapping_versions (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_offerings ADD CONSTRAINT fk_subject_offerings_3 FOREIGN KEY (tenant_id, curriculum_subject_id) REFERENCES curriculum_subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teaching_assignments ADD CONSTRAINT fk_teaching_assignments_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_2 FOREIGN KEY (tenant_id, subject_offering_id, section_id) REFERENCES subject_offerings (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_enrollments ADD CONSTRAINT fk_subject_enrollments_3 FOREIGN KEY (tenant_id, section_enrollment_id, section_id) REFERENCES section_enrollments (tenant_id, id, section_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_2 FOREIGN KEY (tenant_id, mapping_id) REFERENCES mapping_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_subject_proposals ADD CONSTRAINT fk_mapping_subject_proposals_3 FOREIGN KEY (tenant_id, confirmed_curriculum_subject_id) REFERENCES curriculum_subjects (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_2 FOREIGN KEY (tenant_id, subject_proposal_id) REFERENCES mapping_subject_proposals (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mapping_teacher_proposals ADD CONSTRAINT fk_mapping_teacher_proposals_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_3 FOREIGN KEY (tenant_id, faculty_id) REFERENCES faculty_profiles (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_4 FOREIGN KEY (tenant_id, replaces_assignment_id, subject_offering_id) REFERENCES teaching_assignments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_5 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE teacher_change_requests ADD CONSTRAINT fk_teacher_change_requests_6 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
