BEGIN;
GRANT USAGE ON SCHEMA auth_private TO cc_catalog_maintainer;
CREATE FUNCTION auth_private.stage_actor(session_hash text,acting_grant uuid)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public,auth_private AS $$
 SELECT auth_private.catalog_actor(session_hash,acting_grant,'catalog.reviewDecision');
$$;
REVOKE ALL ON FUNCTION auth_private.stage_actor(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_private.stage_actor(text,uuid) TO cc_catalog_maintainer;
COMMIT;
