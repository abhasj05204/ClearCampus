BEGIN;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_2 FOREIGN KEY (tenant_id, program_id) REFERENCES program_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_3 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_policies ADD CONSTRAINT fk_attendance_policies_4 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_2 FOREIGN KEY (tenant_id, subject_offering_id) REFERENCES subject_offerings (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_3 FOREIGN KEY (tenant_id, policy_id) REFERENCES attendance_policies (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_registers ADD CONSTRAINT fk_attendance_registers_4 FOREIGN KEY (closed_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_periods ADD CONSTRAINT fk_attendance_periods_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_periods ADD CONSTRAINT fk_attendance_periods_2 FOREIGN KEY (tenant_id, register_id, subject_offering_id) REFERENCES attendance_registers (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_2 FOREIGN KEY (tenant_id, period_id, subject_offering_id) REFERENCES attendance_periods (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_3 FOREIGN KEY (tenant_id, subject_enrollment_id, subject_offering_id) REFERENCES subject_enrollments (tenant_id, id, subject_offering_id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_4 FOREIGN KEY (recorded_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE attendance_entries ADD CONSTRAINT fk_attendance_entries_5 FOREIGN KEY (tenant_id, correction_id) REFERENCES correction_requests (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
