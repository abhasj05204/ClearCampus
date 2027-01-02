BEGIN;
-- Identity service can create an independently approved membership; operational tenant role remains separate.
CREATE POLICY membership_provision ON members FOR INSERT TO cc_identity_runtime WITH CHECK (status='ACTIVE' AND left_on IS NULL);
GRANT INSERT (tenant_id,user_id,institution_code,status,joined_on) ON members TO cc_identity_runtime;
-- The runtime must not rewrite the approved permission ceiling.
REVOKE INSERT,UPDATE ON roles,permissions,role_permissions FROM cc_identity_runtime;
CREATE INDEX auth_action_expiry ON auth_private.action_tokens(expires_at) WHERE consumed_at IS NULL;
CREATE INDEX auth_event_actor_time ON auth_private.security_events(actor_id,occurred_at DESC);
COMMIT;
