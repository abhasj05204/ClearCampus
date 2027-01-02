// All identities and academic operations are synthetic, in the disposable F07 database.
import assert from 'node:assert/strict';
import { newSession } from '../../apps/api/dist/security/session.js';
import { randomUUID } from 'node:crypto';

export async function validateScopes({ owner, db, base, tenant, otherTenant, admin, reviewer }) {
  let checks = 0;
  const date = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const add = async (table, row) => {
    const keys = Object.keys(row);
    const { rows } = await owner.query(
      'INSERT INTO ' +
        table +
        '(' +
        keys.join(',') +
        ') VALUES(' +
        keys.map((_, i) => '$' + (i + 1)).join(',') +
        ') RETURNING id',
      Object.values(row),
    );
    return rows[0].id;
  };
  const local = (table, t, row) => add(table, { tenant_id: t, ...row });
  const user = async (name, t) => {
    const email = randomUUID() + '@scope.invalid';
    const id = await add('users', { email, display_name: name });
    await owner.query(
      'INSERT INTO auth_private.credentials(user_id,email,password_hash,verified_at) SELECT $1,$2,password_hash,now() FROM auth_private.credentials WHERE user_id=$3',
      [id, email, admin],
    );
    const member = t
      ? await local('members', t, {
          user_id: id,
          institution_code: name,
          status: 'ACTIVE',
          joined_on: date(-30),
        })
      : null;
    const session = await db.transaction((tx) => newSession(tx, id, true));
    return { id, member, session };
  };
  const grant = async (u, role, scope, permission = true) => {
    const id = await add('role_grants', {
      user_id: u.id,
      role_code: role,
      ...scope,
      starts_at: new Date(Date.now() - 60000),
      granted_by: admin,
      approved_by: reviewer,
    });
    if (permission)
      await owner.query(
        "INSERT INTO grant_permissions(grant_id,role_code,permission_code) SELECT $1,role_code,permission_code FROM role_permissions WHERE role_code=$2 AND permission_code='academic.subjectGet'",
        [id, role],
      );
    return id;
  };
  const contexts = [];
  for (const [i, t] of [
    [1, tenant],
    [2, tenant],
    [3, otherTenant],
  ]) {
    const {
      rows: [cat],
    } = await owner.query('SELECT id FROM college_programs WHERE college_id=$1 LIMIT 1', [t]);
    const dep = await local('academic_departments', t, {
      code: 'SCOPE-' + i,
      name: 'Synthetic Scope ' + i,
      state: 'ACTIVE',
    });
    let session = contexts.find((x) => x.t === t)?.session;
    if (!session)
      session = await local('academic_sessions', t, {
        label: 'SCOPE-' + i,
        starts_on: date(-180),
        ends_on: date(180),
        state: 'ACTIVE',
      });
    const program = await local('program_offerings', t, {
      catalog_program_id: cat.id,
      department_id: dep,
      program_code: 'SCOPE-' + i,
      term_system: 'SEMESTER',
      duration_years: 4,
      term_count: 8,
      effective_from: date(-180),
      evidence_uri: 'https://synthetic.invalid/scope',
      confirmed_by: admin,
      state: 'ACTIVE',
    });
    const cohort = await local('cohorts', t, {
      program_id: program,
      admission_session_id: session,
      code: 'SCOPE-' + i,
      state: 'ACTIVE',
    });
    const curriculum = await local('curriculum_versions', t, {
      program_id: program,
      version_label: 'SCOPE-1',
      effective_from: date(-180),
      state: 'PUBLISHED',
      created_by: admin,
      approved_by: reviewer,
      approved_at: new Date(),
    });
    const term = await local('cohort_terms', t, {
      cohort_id: cohort,
      program_id: program,
      session_id: session,
      curriculum_id: curriculum,
      year_no: 1,
      term_no: 1,
      starts_on: date(-90),
      ends_on: date(90),
      state: 'ACTIVE',
    });
    const section = await local('sections', t, {
      cohort_term_id: term,
      cohort_id: cohort,
      code: '1',
      state: 'ACTIVE',
    });
    const mapping = await local('mapping_versions', t, {
      section_id: section,
      revision: 1,
      state: 'DRAFT',
      created_by: admin,
    });
    const teacher = await user('SCOPE-TEACHER-' + i, t);
    const faculty = await local('faculty_profiles', t, {
      member_id: teacher.member,
      department_id: dep,
      state: 'ACTIVE',
    });
    const offerings = [];
    for (let j = 1; j <= 2; j++) {
      const code = 'SCOPE-' + i + '-' + j;
      const subject = await local('subjects', t, {
        code,
        title: code,
        department_id: dep,
        state: 'ACTIVE',
      });
      const cs = await local('curriculum_subjects', t, {
        curriculum_id: curriculum,
        subject_id: subject,
        term_no: 1,
        kind: 'THEORY',
        requirement: 'MANDATORY',
      });
      const proposal = await local('mapping_subject_proposals', t, {
        mapping_id: mapping,
        code,
        title: code,
        kind: 'THEORY',
        requirement: 'MANDATORY',
        state: 'PROPOSED',
      });
      await local('mapping_teacher_proposals', t, {
        subject_proposal_id: proposal,
        faculty_id: faculty,
        assignment_kind: 'PRIMARY',
        starts_on: date(-90),
      });
      await owner.query(
        "UPDATE mapping_subject_proposals SET state='CONFIRMED',confirmed_curriculum_subject_id=$1 WHERE id=$2",
        [cs, proposal],
      );
      const offering = await local('subject_offerings', t, {
        section_id: section,
        mapping_id: mapping,
        curriculum_subject_id: cs,
        state: 'ACTIVE',
      });
      await local('teaching_assignments', t, {
        subject_offering_id: offering,
        faculty_id: faculty,
        assignment_kind: 'PRIMARY',
        starts_on: date(-90),
        state: 'ACTIVE',
      });
      offerings.push(offering);
    }
    await owner.query(
      "UPDATE mapping_versions SET state='PUBLISHED',reviewed_by=$1,reviewed_at=now(),published_at=now() WHERE id=$2",
      [reviewer, mapping],
    );
    contexts.push({ t, dep, session, cohort, term, section, offerings, teacher, faculty });
  }
  const [a, b, c] = contexts;
  const access = async (u, g, o, expected) => {
    const r = await fetch(base + '/offerings/' + o, {
      headers: { cookie: 'cc_session=' + u.session.raw, 'x-acting-grant': g },
    });
    const json = await r.json();
    assert.equal(r.status, expected, JSON.stringify(json));
    if (expected === 200) assert.equal(json.id, o);
    checks++;
  };
  const college = await user('SCOPE-ADMIN', tenant),
    hod = await user('SCOPE-HOD', tenant),
    coord = await user('SCOPE-COORD', tenant),
    student = await user('SCOPE-STUDENT', tenant);
  const cg = await grant(college, 'COLLEGE_ADMIN', { tenant_id: tenant });
  const hg = await grant(hod, 'HOD', { tenant_id: tenant, department_id: a.dep });
  const sg = await grant(coord, 'COORDINATOR', { tenant_id: tenant, section_id: a.section });
  const fg = await grant(a.teacher, 'FACULTY', { tenant_id: tenant });
  const facultyExtra = await grant(a.teacher, 'COORDINATOR', {
    tenant_id: tenant,
    section_id: b.section,
  });
  const stg = await grant(student, 'STUDENT', { tenant_id: tenant });
  const profile = await local('student_profiles', tenant, {
    member_id: student.member,
    registration_code: 'SCOPE-STUDENT',
    state: 'ACTIVE',
  });
  const enrollment = await local('enrollments', tenant, {
    student_id: profile,
    cohort_id: a.cohort,
    admitted_on: date(-120),
    state: 'ACTIVE',
  });
  const sectionEnrollment = await local('section_enrollments', tenant, {
    enrollment_id: enrollment,
    section_id: a.section,
    cohort_id: a.cohort,
    cohort_term_id: a.term,
    starts_on: date(-90),
    state: 'ACTIVE',
  });
  await local('subject_enrollments', tenant, {
    subject_offering_id: a.offerings[0],
    section_enrollment_id: sectionEnrollment,
    section_id: a.section,
    starts_on: date(-90),
    state: 'ACTIVE',
  });
  // Use a separately assigned faculty for the second offering to test same-section denial.
  await owner.query(
    "UPDATE teaching_assignments SET state='ENDED',ends_on=current_date-1 WHERE subject_offering_id=$1",
    [a.offerings[1]],
  );
  await access(college, cg, a.offerings[0], 200);
  await access(college, cg, b.offerings[0], 200);
  await access(college, cg, c.offerings[0], 404);
  await access(hod, hg, a.offerings[0], 200);
  await access(hod, hg, b.offerings[0], 404);
  await access(coord, sg, a.offerings[1], 200);
  await access(coord, sg, b.offerings[0], 404);
  await access(a.teacher, fg, a.offerings[0], 200);
  await access(a.teacher, fg, a.offerings[1], 404);
  await access(a.teacher, fg, b.offerings[0], 404);
  await access(a.teacher, facultyExtra, b.offerings[0], 200);
  await access(a.teacher, facultyExtra, a.offerings[0], 404);
  await access(student, stg, a.offerings[0], 200);
  await access(student, stg, a.offerings[1], 404);
  await access(student, stg, c.offerings[0], 404);
  await access(student, cg, a.offerings[0], 403);
  const {
    rows: [authority],
  } = await owner.query('SELECT university_id FROM college_programs WHERE college_id=$1 LIMIT 1', [
    tenant,
  ]);
  const uni = await user('SCOPE-UNIVERSITY', null);
  const ug = await grant(uni, 'UNIVERSITY_ADMIN', { university_id: authority.university_id });
  const superUser = {
    id: admin,
    session: await db.transaction((tx) => newSession(tx, admin, true)),
  };
  const {
    rows: [rootGrant],
  } = await owner.query("SELECT id FROM role_grants WHERE user_id=$1 AND role_code='SUPER_ADMIN'", [
    admin,
  ]);
  await access(uni, ug, a.offerings[0], 403);
  await access(superUser, rootGrant.id, a.offerings[0], 403);
  await owner.query("UPDATE members SET status='SUSPENDED' WHERE id=$1", [student.member]);
  await access(student, stg, a.offerings[0], 403);
  await owner.query('DELETE FROM grant_permissions WHERE grant_id=$1', [hg]);
  await access(hod, hg, a.offerings[0], 403);
  await Promise.all([
    access(college, cg, a.offerings[0], 200),
    access(college, cg, c.offerings[0], 404),
  ]);
  console.log('F07_SCOPE_POSTGRES_PASS', JSON.stringify({ checks }));
  return checks;
}
