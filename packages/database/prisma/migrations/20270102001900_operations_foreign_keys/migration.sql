BEGIN;

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_2 FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE tenant_config_versions ADD CONSTRAINT fk_tenant_config_versions_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_2 FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_3 FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_jobs ADD CONSTRAINT fk_import_jobs_4 FOREIGN KEY (tenant_id, source_file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_2 FOREIGN KEY (tenant_id, job_id) REFERENCES import_jobs (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE import_rows ADD CONSTRAINT fk_import_rows_3 FOREIGN KEY (tenant_id, result_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE audit_events ADD CONSTRAINT fk_audit_events_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE idempotency_keys ADD CONSTRAINT fk_idempotency_keys_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE outbox_events ADD CONSTRAINT fk_outbox_events_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_2 FOREIGN KEY (tenant_id, recipient_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notifications ADD CONSTRAINT fk_notifications_3 FOREIGN KEY (tenant_id, event_id) REFERENCES outbox_events (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_preferences ADD CONSTRAINT fk_notification_preferences_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_preferences ADD CONSTRAINT fk_notification_preferences_2 FOREIGN KEY (tenant_id, recipient_member_id) REFERENCES members (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_deliveries ADD CONSTRAINT fk_notification_deliveries_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE notification_deliveries ADD CONSTRAINT fk_notification_deliveries_2 FOREIGN KEY (tenant_id, notification_id) REFERENCES notifications (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_1 FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_2 FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_3 FOREIGN KEY (grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE export_jobs ADD CONSTRAINT fk_export_jobs_4 FOREIGN KEY (tenant_id, file_id) REFERENCES file_assets (tenant_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

COMMIT;
