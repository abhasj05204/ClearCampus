-- Cross-row guards SQL implementation; apply after proposed_schema.sql, before security.sql.
-- Guards are deliberately partial; service invariants and transaction checks in LLD are additionally mandatory.
BEGIN;
CREATE FUNCTION guard_cohort_term() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE mode text; n integer; y integer; ss date; se date;
BEGIN
 SELECT term_system,term_count INTO STRICT mode,n FROM program_offerings WHERE tenant_id=NEW.tenant_id AND id=NEW.program_id;
 SELECT starts_on,ends_on INTO STRICT ss,se FROM academic_sessions WHERE tenant_id=NEW.tenant_id AND id=NEW.session_id;
 y := CASE WHEN mode='SEMESTER' THEN (NEW.term_no+1)/2 ELSE NEW.term_no END;
 IF NEW.term_no>n OR NEW.year_no<>y OR NEW.starts_on<ss OR NEW.ends_on>se THEN RAISE EXCEPTION 'term outside confirmed program/year/session' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER cohort_term_guard BEFORE INSERT OR UPDATE ON cohort_terms FOR EACH ROW EXECUTE FUNCTION guard_cohort_term();
CREATE FUNCTION guard_subject_offering() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE curr uuid; term integer; c2 uuid; t2 integer;
BEGIN
 SELECT ct.curriculum_id,ct.term_no INTO STRICT curr,term FROM sections s JOIN cohort_terms ct ON ct.id=s.cohort_term_id AND ct.tenant_id=s.tenant_id WHERE s.id=NEW.section_id AND s.tenant_id=NEW.tenant_id;
 SELECT curriculum_id,term_no INTO STRICT c2,t2 FROM curriculum_subjects WHERE id=NEW.curriculum_subject_id AND tenant_id=NEW.tenant_id;
 IF curr<>c2 OR term<>t2 THEN RAISE EXCEPTION 'subject not in assigned curriculum term' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER subject_offering_guard BEFORE INSERT OR UPDATE ON subject_offerings FOR EACH ROW EXECUTE FUNCTION guard_subject_offering();
CREATE FUNCTION guard_mark_score() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE max_value numeric;
BEGIN SELECT max_score INTO STRICT max_value FROM assessments WHERE id=NEW.assessment_id AND tenant_id=NEW.tenant_id;
 IF NEW.score>max_value THEN RAISE EXCEPTION 'score exceeds component max' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
CREATE TRIGGER mark_score_guard BEFORE INSERT OR UPDATE ON mark_entries FOR EACH ROW EXECUTE FUNCTION guard_mark_score();
CREATE FUNCTION guard_attendance_count() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE max_held integer; a date; b date; x date; y date;
BEGIN
 SELECT planned_held,(starts_at AT TIME ZONE 'Asia/Kolkata')::date,((ends_at - interval '1 microsecond') AT TIME ZONE 'Asia/Kolkata')::date INTO STRICT max_held,a,b FROM attendance_periods WHERE id=NEW.period_id AND tenant_id=NEW.tenant_id;
 SELECT starts_on,ends_on INTO STRICT x,y FROM subject_enrollments WHERE id=NEW.subject_enrollment_id AND tenant_id=NEW.tenant_id;
 IF NEW.held>max_held OR b<x OR (y IS NOT NULL AND a>y) THEN RAISE EXCEPTION 'attendance outside period/enrollment or excessive held' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER attendance_count_guard BEFORE INSERT OR UPDATE ON attendance_entries FOR EACH ROW EXECUTE FUNCTION guard_attendance_count();
CREATE FUNCTION guard_forwarding() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE d text; state_now text;
BEGIN
 SELECT decision INTO STRICT d FROM clearance_decisions WHERE id=NEW.decision_id AND tenant_id=NEW.tenant_id;
 SELECT state INTO STRICT state_now FROM exam_cases WHERE id=NEW.case_id AND tenant_id=NEW.tenant_id FOR UPDATE;
 IF d<>'APPROVED' OR state_now<>'APPROVED' OR EXISTS(SELECT 1 FROM clearance_decisions cd WHERE cd.tenant_id=NEW.tenant_id AND cd.case_id=NEW.case_id AND cd.revision>(SELECT revision FROM clearance_decisions WHERE id=NEW.decision_id)) THEN RAISE EXCEPTION 'requires current approved decision' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER forward_guard BEFORE INSERT ON forwarding_events FOR EACH ROW EXECUTE FUNCTION guard_forwarding();
CREATE FUNCTION guard_clean_file() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE st text;
BEGIN SELECT state INTO STRICT st FROM file_assets WHERE tenant_id=NEW.tenant_id AND id=NEW.file_id;
 IF st<>'CLEAN' THEN RAISE EXCEPTION 'only clean files attach' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
CREATE TRIGGER task_file_guard BEFORE INSERT OR UPDATE ON task_files FOR EACH ROW EXECUTE FUNCTION guard_clean_file();
CREATE TRIGGER submission_file_guard BEFORE INSERT OR UPDATE ON submission_files FOR EACH ROW EXECUTE FUNCTION guard_clean_file();
COMMIT;
