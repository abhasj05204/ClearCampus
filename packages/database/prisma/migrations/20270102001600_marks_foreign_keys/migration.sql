BEGIN;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessment_schemes ADD CONSTRAINT fk_assessment_schemes_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessments ADD CONSTRAINT fk_assessments_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE assessments ADD CONSTRAINT fk_assessments_2 FOREIGN KEY (tenant_id, scheme_id, subject_offering_id) REFERENCES assessment_schemes (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_2 FOREIGN KEY (tenant_id, assessment_id, subject_offering_id) REFERENCES assessments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_4 FOREIGN KEY (recorded_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_5 FOREIGN KEY (published_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE mark_entries ADD CONSTRAINT fk_mark_entries_6 FOREIGN KEY (tenant_id, correction_id) REFERENCES correction_requests (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
