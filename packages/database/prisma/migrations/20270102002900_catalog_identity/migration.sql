BEGIN;
-- Authenticated application wrapper. Existing offline catalog operator CLI remains privileged and separately controlled.
CREATE FUNCTION auth_private.catalog_actor(session_hash text, acting_grant uuid, required_permission text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,auth_private AS $$
DECLARE actor uuid;
BEGIN
 SELECT s.user_id INTO actor FROM public.sessions s JOIN public.users u ON u.id=s.user_id
 JOIN auth_private.credentials c ON c.user_id=u.id JOIN auth_private.session_state st ON st.session_id=s.id
 JOIN public.role_grants g ON g.user_id=u.id AND g.id=acting_grant
 JOIN public.grant_permissions p ON p.grant_id=g.id AND p.role_code=g.role_code AND p.permission_code=required_permission
 JOIN public.role_permissions rp ON rp.role_code=p.role_code AND rp.permission_code=p.permission_code
 WHERE s.token_hash=session_hash AND s.revoked_at IS NULL AND s.auth_epoch=u.auth_epoch
 AND s.expires_at>now() AND s.mfa_at IS NOT NULL AND st.last_seen>now()-interval '30 minutes'
 AND st.reauthenticated_at>now()-interval '5 minutes' AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL
 AND g.role_code='SUPER_ADMIN' AND g.revoked_at IS NULL AND g.starts_at<=now() AND (g.ends_at IS NULL OR g.ends_at>now());
 IF actor IS NULL THEN RAISE EXCEPTION 'Authenticated catalog operator required' USING ERRCODE='42501'; END IF;
 RETURN actor;
END $$;
CREATE FUNCTION auth_private.publish_catalog(session_hash text,acting_grant uuid,release_version text,expected_hash text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,auth_private AS $$
BEGIN RETURN public.cc_publish_catalog(release_version,expected_hash,auth_private.catalog_actor(session_hash,acting_grant,'catalog.releaseApprove')); END $$;
CREATE FUNCTION auth_private.review_catalog(session_hash text,acting_grant uuid,item uuid,expected_version integer,new_state text,evidence text,explanation text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,auth_private AS $$
BEGIN RETURN public.cc_review_catalog_item(item,expected_version,auth_private.catalog_actor(session_hash,acting_grant,'catalog.reviewDecision'),new_state,evidence,explanation); END $$;
REVOKE ALL ON FUNCTION auth_private.catalog_actor(text,uuid,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION auth_private.publish_catalog(text,uuid,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION auth_private.review_catalog(text,uuid,uuid,integer,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_private.publish_catalog(text,uuid,text,text),auth_private.review_catalog(text,uuid,uuid,integer,text,text,text) TO cc_identity_runtime;
COMMIT;
