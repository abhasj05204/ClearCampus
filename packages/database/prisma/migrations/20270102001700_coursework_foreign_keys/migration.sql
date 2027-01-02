BEGIN;

ALTER TABLE file_assets ADD CONSTRAINT fk_file_assets_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE file_assets ADD CONSTRAINT fk_file_assets_2 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_2 FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_versions ADD CONSTRAINT fk_task_versions_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_2 FOREIGN KEY (tenant_id, task_version_id) REFERENCES task_versions (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_files ADD CONSTRAINT fk_task_files_3 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_2 FOREIGN KEY (tenant_id, task_id, subject_offering_id) REFERENCES tasks (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE task_extensions ADD CONSTRAINT fk_task_extensions_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_2 FOREIGN KEY (tenant_id, task_id, subject_offering_id) REFERENCES tasks (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_3 FOREIGN KEY (tenant_id, task_version_id, task_id) REFERENCES task_versions (tenant_id, id, task_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_4 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_attempts ADD CONSTRAINT fk_submission_attempts_5 FOREIGN KEY (submitted_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_2 FOREIGN KEY (tenant_id, attempt_id) REFERENCES submission_attempts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_files ADD CONSTRAINT fk_submission_files_3 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_2 FOREIGN KEY (tenant_id, attempt_id) REFERENCES submission_attempts (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE submission_reviews ADD CONSTRAINT fk_submission_reviews_3 FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
