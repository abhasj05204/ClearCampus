BEGIN;
CREATE POLICY membership_lifecycle ON members FOR UPDATE TO cc_identity_runtime USING (true)
WITH CHECK (status IN ('ACTIVE','SUSPENDED','LEFT'));
GRANT UPDATE (status,left_on,version) ON members TO cc_identity_runtime;
GRANT SELECT (version) ON members TO cc_identity_runtime;
ALTER TABLE auth_private.security_events ADD COLUMN target_ref text, ADD COLUMN tenant_id uuid, ADD COLUMN acting_grant_id uuid;
COMMIT;
