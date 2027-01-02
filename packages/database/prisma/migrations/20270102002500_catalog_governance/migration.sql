BEGIN;
-- A separate publisher is privileged only through narrowly scoped functions.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='cc_catalog_publisher') THEN
    CREATE ROLE cc_catalog_publisher NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS NOREPLICATION;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='cc_catalog_publisher' AND
    (rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication OR rolinherit))
    OR EXISTS (SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname='cc_catalog_publisher'))
  THEN RAISE EXCEPTION 'Unsafe catalog publisher role'; END IF;
END $$;
GRANT USAGE ON SCHEMA public TO cc_catalog_publisher;
GRANT SELECT ON catalog_releases,catalog_release_records,catalog_review_items,catalog_review_events TO cc_catalog_publisher;
REVOKE UPDATE ON catalog_releases,catalog_review_items FROM cc_catalog_maintainer;
REVOKE INSERT ON catalog_review_events FROM cc_catalog_maintainer;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['courses','data_sources','specializations','states','college_groups','districts','colleges','universities','college_affiliations','departments','institution_relationships','college_programs'] LOOP
    EXECUTE format('REVOKE INSERT, UPDATE ON public.%I FROM cc_catalog_maintainer',t);
    EXECUTE format('REVOKE SELECT ON public.%I FROM cc_catalog_reader',t);
    -- Published snapshot only: reject drift and exclude staged, historical and review rows.
    EXECUTE format('CREATE VIEW public.%I WITH (security_barrier=true) AS
      SELECT c.* FROM public.%I c WHERE EXISTS (
        SELECT 1 FROM public.catalog_release_records r JOIN public.catalog_releases l ON l.id=r.release_id
        WHERE r.source_table=%L AND r.source_key=c.id::text AND r.disposition=''STRICT''
          AND l.state=''APPROVED'' AND l.approved_at IS NOT NULL AND r.payload=to_jsonb(c))',
        'cc_public_'||t,t,t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC','cc_public_'||t);
    EXECUTE format('GRANT SELECT ON public.%I TO cc_catalog_reader','cc_public_'||t);
  END LOOP;
END $$;
CREATE VIEW cc_public_catalog_releases WITH (security_barrier=true) AS
  SELECT version, approved_at, seed_sha256 FROM catalog_releases WHERE state='APPROVED' AND approved_at IS NOT NULL;
REVOKE ALL ON cc_public_catalog_releases FROM PUBLIC;
GRANT SELECT ON cc_public_catalog_releases TO cc_catalog_reader;
-- Stage rows can only be appended while a release is staged. Existing history is immutable.
CREATE FUNCTION cc_catalog_stage_only() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.catalog_releases WHERE id=NEW.release_id AND state='STAGED' FOR UPDATE)
    THEN RAISE EXCEPTION 'Release is not staged' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cc_catalog_stage_only BEFORE INSERT ON catalog_release_records FOR EACH ROW EXECUTE FUNCTION cc_catalog_stage_only();
CREATE TRIGGER cc_catalog_stage_only BEFORE INSERT ON catalog_review_items FOR EACH ROW EXECUTE FUNCTION cc_catalog_stage_only();
-- Stage login cannot create a pre-approved release, even with direct INSERT.
CREATE FUNCTION cc_catalog_new_release() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
  IF NEW.state <> 'STAGED' OR NEW.approved_at IS NOT NULL OR NEW.approved_by IS NOT NULL
    THEN RAISE EXCEPTION 'New release must be staged' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cc_catalog_new_release BEFORE INSERT ON catalog_releases FOR EACH ROW EXECUTE FUNCTION cc_catalog_new_release();
-- Actor identity is supplied by the trusted operator, not by a public HTTP request.
CREATE FUNCTION cc_catalog_assert_actor(actor uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.users u JOIN public.role_grants g ON g.user_id=u.id
    WHERE u.id=actor AND u.disabled_at IS NULL AND g.role_code='SUPER_ADMIN' AND g.revoked_at IS NULL
    AND g.starts_at<=now() AND (g.ends_at IS NULL OR g.ends_at>now()))
    THEN RAISE EXCEPTION 'Active SUPER_ADMIN operator required' USING ERRCODE='42501'; END IF;
END $$;
REVOKE ALL ON FUNCTION cc_catalog_assert_actor(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cc_catalog_assert_actor(uuid) TO cc_catalog_maintainer,cc_catalog_publisher;
COMMIT;
