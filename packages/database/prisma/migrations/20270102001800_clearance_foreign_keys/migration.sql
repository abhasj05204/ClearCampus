BEGIN;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_3 FOREIGN KEY (tenant_id, attendance_policy_id, program_id) REFERENCES attendance_policies (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_4 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_policies ADD CONSTRAINT fk_clearance_policies_5 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_2 FOREIGN KEY (tenant_id, cohort_term_id, program_id) REFERENCES cohort_terms (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cycles ADD CONSTRAINT fk_exam_cycles_3 FOREIGN KEY (tenant_id, policy_id, program_id) REFERENCES clearance_policies (tenant_id, id, program_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_2 FOREIGN KEY (tenant_id, exam_cycle_id, cohort_term_id) REFERENCES exam_cycles (tenant_id, id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE exam_cases ADD CONSTRAINT fk_exam_cases_3 FOREIGN KEY (tenant_id, section_enrollment_id, cohort_term_id) REFERENCES section_enrollments (tenant_id, id, cohort_term_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_2 FOREIGN KEY (tenant_id, case_id, section_enrollment_id) REFERENCES exam_cases (tenant_id, id, section_enrollment_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_requirements ADD CONSTRAINT fk_case_requirements_3 FOREIGN KEY (tenant_id, subject_enrollment_id, section_enrollment_id) REFERENCES subject_enrollments (tenant_id, id, section_enrollment_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_2 FOREIGN KEY (tenant_id, requirement_id) REFERENCES case_requirements (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE subject_signoffs ADD CONSTRAINT fk_subject_signoffs_3 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_2 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_3 FOREIGN KEY (tenant_id, requirement_id, case_id) REFERENCES case_requirements (tenant_id, id, case_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_4 FOREIGN KEY (tenant_id, evidence_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_5 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE case_exceptions ADD CONSTRAINT fk_case_exceptions_6 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_2 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_3 FOREIGN KEY (tenant_id, policy_id) REFERENCES clearance_policies (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE clearance_decisions ADD CONSTRAINT fk_clearance_decisions_4 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_2 FOREIGN KEY (tenant_id, decision_id, case_id) REFERENCES clearance_decisions (tenant_id, id, case_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_3 FOREIGN KEY (tenant_id, receipt_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE forwarding_events ADD CONSTRAINT fk_forwarding_events_4 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_2 FOREIGN KEY (tenant_id, attendance_entry_id) REFERENCES attendance_entries (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_3 FOREIGN KEY (tenant_id, mark_entry_id) REFERENCES mark_entries (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_4 FOREIGN KEY (tenant_id, case_id) REFERENCES exam_cases (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_5 FOREIGN KEY (tenant_id, member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_6 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE correction_requests ADD CONSTRAINT fk_correction_requests_7 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
