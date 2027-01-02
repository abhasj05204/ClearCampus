BEGIN;
CREATE TABLE auth_private.mail_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 envelope text,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts>=0),
 sent_at timestamptz,
 abandoned_at timestamptz,
 CHECK((sent_at IS NULL AND abandoned_at IS NULL AND envelope IS NOT NULL) OR
       (envelope IS NULL AND (sent_at IS NOT NULL OR abandoned_at IS NOT NULL)))
);
CREATE INDEX auth_mail_due ON auth_private.mail_outbox(next_attempt_at) WHERE envelope IS NOT NULL;
REVOKE ALL ON auth_private.mail_outbox FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON auth_private.mail_outbox TO cc_identity_runtime;
-- Maintenance is bounded to stale transient records; no privilege to delete audit history.
CREATE FUNCTION auth_private.cleanup() RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public,auth_private AS $$
BEGIN
 UPDATE auth_private.mail_outbox SET envelope=NULL,abandoned_at=now()
 WHERE envelope IS NOT NULL AND expires_at<=now();
 DELETE FROM auth_private.mail_outbox WHERE envelope IS NULL AND created_at<now()-interval '30 days';
 DELETE FROM auth_private.action_tokens WHERE expires_at<now()-interval '1 day';
 DELETE FROM auth_private.rate_buckets WHERE window_start<now()-interval '1 day';
 UPDATE public.sessions s SET revoked_at=now() WHERE s.revoked_at IS NULL AND
 (s.expires_at<=now() OR EXISTS(SELECT 1 FROM auth_private.session_state st WHERE st.session_id=s.id AND st.last_seen<now()-interval '30 minutes'));
END $$;
REVOKE ALL ON FUNCTION auth_private.cleanup() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_private.cleanup() TO cc_identity_runtime;
COMMIT;
