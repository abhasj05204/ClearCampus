BEGIN;
CREATE FUNCTION cc_publish_catalog(release_version text, expected_hash text, actor uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE rel public.catalog_releases%ROWTYPE; t text; r record; expected integer; actual integer; same boolean; total integer:=0;
BEGIN
  PERFORM pg_advisory_xact_lock(611605);
  PERFORM public.cc_catalog_assert_actor(actor);
  SELECT * INTO STRICT rel FROM public.catalog_releases WHERE version=release_version FOR UPDATE;
  IF rel.seed_sha256<>expected_hash OR rel.manifest->>'stagedBy' IS NULL OR rel.manifest->>'stagedBy'=actor::text
    THEN RAISE EXCEPTION 'Release hash mismatch or independent approver required' USING ERRCODE='23514'; END IF;
  IF rel.state NOT IN ('STAGED','APPROVED') THEN RAISE EXCEPTION 'Release not staged'; END IF;
  FOREACH t IN ARRAY ARRAY['courses','data_sources','specializations','states','college_groups','districts','colleges','universities','college_affiliations','departments','institution_relationships','college_programs'] LOOP
    expected := (rel.manifest->'counts'->>t)::integer;
    SELECT count(*) INTO actual FROM public.catalog_release_records WHERE release_id=rel.id AND source_table=t AND disposition='STRICT';
    IF expected IS NULL OR actual<>expected THEN RAISE EXCEPTION 'Strict count mismatch for %',t; END IF;
    FOR r IN SELECT source_key,payload FROM public.catalog_release_records
      WHERE release_id=rel.id AND source_table=t AND disposition='STRICT' ORDER BY source_key LOOP
      IF r.payload->>'id' IS DISTINCT FROM r.source_key OR
         (t='data_sources' AND r.payload->>'official' IS DISTINCT FROM 'true') OR
         (r.payload ? 'verification_status' AND r.payload->>'verification_status' IS DISTINCT FROM
           CASE WHEN t='college_groups' THEN 'PARTIALLY_VERIFIED' ELSE 'VERIFIED' END) OR
         (t IN ('colleges','universities') AND r.payload->>'status' IS DISTINCT FROM 'ACTIVE') OR
         (t='college_programs' AND r.payload->>'program_status' IS DISTINCT FROM 'OFFERED_CATALOG')
        THEN RAISE EXCEPTION 'Non-strict row %/%',t,r.source_key; END IF;
      IF rel.state='STAGED' THEN
        EXECUTE format('INSERT INTO public.%I SELECT (jsonb_populate_record(NULL::public.%I,$1)).* ON CONFLICT (id) DO NOTHING',t,t) USING r.payload;
      END IF;
      EXECUTE format('SELECT to_jsonb(c)=$2 FROM public.%I c WHERE id=$1::uuid',t) INTO same USING r.source_key,r.payload;
      IF same IS DISTINCT FROM true THEN RAISE EXCEPTION 'Catalog collision or field mismatch %/%',t,r.source_key USING ERRCODE='23514'; END IF;
      total := total+1;
    END LOOP;
  END LOOP;
  IF total<>(SELECT count(*) FROM public.catalog_release_records WHERE release_id=rel.id AND disposition='STRICT')
    THEN RAISE EXCEPTION 'Unexpected strict table'; END IF;
  IF rel.state='APPROVED' THEN RETURN 0; END IF;
  UPDATE public.catalog_releases SET state='APPROVED',approved_by=actor,approved_at=now() WHERE id=rel.id;
  INSERT INTO public.platform_audit_events(actor_id,action,resource_ref,request_id,details)
    VALUES(actor,'CATALOG_PUBLISHED',rel.id::text,gen_random_uuid()::text,jsonb_build_object('version',release_version,'seedSha256',expected_hash,'records',total));
  RETURN total;
END $$;
REVOKE ALL ON FUNCTION cc_publish_catalog(text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cc_publish_catalog(text,text,uuid) TO cc_catalog_publisher;
-- Corrections are decisions on evidence, not promotion into the strict projection.
CREATE FUNCTION cc_review_catalog_item(item uuid, expected_version integer, actor uuid, new_state text, evidence text, explanation text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE old public.catalog_review_items%ROWTYPE;
BEGIN
  PERFORM public.cc_catalog_assert_actor(actor);
  SELECT * INTO STRICT old FROM public.catalog_review_items WHERE id=item FOR UPDATE;
  IF old.version<>expected_version OR NOT ((old.state='OPEN' AND new_state IN ('IN_REVIEW','REJECTED')) OR
      (old.state='IN_REVIEW' AND new_state IN ('RESOLVED','REJECTED','OPEN')))
      OR length(trim(evidence))=0 OR length(trim(explanation))=0
    THEN RAISE EXCEPTION 'Invalid review transition' USING ERRCODE='23514'; END IF;
  UPDATE public.catalog_review_items SET state=new_state,version=version+1 WHERE id=item;
  INSERT INTO public.catalog_review_events(item_id,actor_id,decision,evidence_uri,reason)
    VALUES(item,actor,new_state,evidence,explanation);
  RETURN old.version+1;
END $$;
REVOKE ALL ON FUNCTION cc_review_catalog_item(uuid,integer,uuid,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cc_review_catalog_item(uuid,integer,uuid,text,text,text) TO cc_catalog_publisher;
COMMIT;
