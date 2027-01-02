BEGIN;
CREATE SCHEMA auth_private;
REVOKE ALL ON SCHEMA auth_private FROM PUBLIC;
GRANT USAGE ON SCHEMA auth_private TO cc_identity_runtime;
CREATE TABLE auth_private.credentials (
 user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE RESTRICT,
 email text NOT NULL UNIQUE CHECK (email=lower(email)),
 password_hash text NOT NULL,
 verified_at timestamptz,
 mfa_secret text,
 mfa_last_step bigint,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE auth_private.session_state (
 session_id uuid PRIMARY KEY REFERENCES public.sessions(id) ON DELETE RESTRICT,
 csrf_hash text NOT NULL,
 last_seen timestamptz NOT NULL DEFAULT now(),
 reauthenticated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE auth_private.action_tokens (
 token_hash text PRIMARY KEY,
 user_id uuid REFERENCES public.users(id) ON DELETE RESTRICT,
 purpose text NOT NULL CHECK (purpose IN ('VERIFY','RESET','MFA_LOGIN','INVITE','MFA_ENROLL')),
 payload jsonb NOT NULL DEFAULT '{}',
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE auth_private.rate_buckets (
 bucket text PRIMARY KEY,
 window_start timestamptz NOT NULL,
 attempts integer NOT NULL CHECK(attempts > 0)
);
CREATE TABLE auth_private.recovery_codes (
 user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
 code_hash text NOT NULL,
 used_at timestamptz,
 PRIMARY KEY(user_id,code_hash)
);
CREATE TABLE auth_private.security_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id uuid REFERENCES public.users(id) ON DELETE RESTRICT,
 action text NOT NULL,
 outcome text NOT NULL,
 request_id text NOT NULL,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_security_events BEFORE UPDATE OR DELETE ON auth_private.security_events
 FOR EACH ROW EXECUTE FUNCTION public.cc_reject_history_change();
REVOKE ALL ON ALL TABLES IN SCHEMA auth_private FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON auth_private.credentials,auth_private.session_state,auth_private.action_tokens,auth_private.rate_buckets,auth_private.recovery_codes TO cc_identity_runtime;
GRANT SELECT,INSERT ON auth_private.security_events TO cc_identity_runtime;
COMMIT;
