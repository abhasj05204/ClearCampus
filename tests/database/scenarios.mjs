// Adapted from frozen F03 scenario suite; against a newly migrated disposable TCP PostgreSQL database.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import pg from 'pg';
import { createTenantDatabase } from '@clearcampus/database';
import { planLegacyCrosswalk } from '../../scripts/legacy-crosswalk.mjs';
const { Client } = pg;
pg.types.setTypeParser(1082, (value) => value);
const root = path.resolve('docs/architecture');
const T = JSON.parse(fs.readFileSync(root + '/schema/model.json'));
const manifest = JSON.parse(fs.readFileSync('datasets/v1.5/seed/manifest.json'));
const baseline = JSON.parse(fs.readFileSync('docs/f04/baseline.json'));
const seed = {
  manifest,
  order: manifest.import_order,
  data: Object.fromEntries(
    manifest.import_order.map((t) => [
      t,
      JSON.parse(fs.readFileSync('datasets/v1.5/seed/' + t + '.json')),
    ]),
  ),
  archive_sha: baseline.research_and_seed_sha256['ClearCampus_Phase1_Research_Package_v1.5.zip'],
  strict_sha: baseline.research_and_seed_sha256['ClearCampus_Verified_Seed_v1.5.zip'],
};
if (
  !process.env.F05_TEST_DATABASE_URL ||
  !/^cc_f05_test_[a-f0-9]+$/.test(new URL(process.env.F05_TEST_DATABASE_URL).pathname.slice(1))
)
  throw Error('Use the disposable test harness only');
const client = new Client({ connectionString: process.env.F05_TEST_DATABASE_URL });
await client.connect();
const db = { query: (q, a) => client.query(q, a), exec: (q) => client.query(q) };
const results = [];
const hash = (x) =>
  createHash('sha256')
    .update(typeof x === 'string' ? x : JSON.stringify(x))
    .digest('hex');
function check(id, value, detail = '') {
  results.push({ id, pass: !!value, detail });
  if (!value) throw Error('check failed ' + id + ' ' + detail);
}
const one = async (q, args = []) => (await db.query(q, args)).rows[0];
const scalar = async (q, args = []) => Object.values(await one(q, args))[0];
const count = async (t, w = 'true', a = []) =>
  Number(await scalar('SELECT count(*) FROM ' + t + ' WHERE ' + w, a));
const insert = async (t, row) => {
  let k = Object.keys(row),
    v = k.map((n) =>
      T[t].columns[n].type === 'jsonb' && row[n] != null ? JSON.stringify(row[n]) : row[n],
    );
  let q =
    'INSERT INTO ' +
    t +
    ' (' +
    k.join(',') +
    ') VALUES (' +
    k.map((_, i) => '$' + (i + 1)).join(',') +
    ') RETURNING *';
  return await one(q, v);
};
const add = async (t, row) => {
  if (!row.id && T[t].columns.id) row = { id: randomUUID(), ...row };
  return (await insert(t, row)).id;
};
async function deny(id, f, code) {
  try {
    await f();
    check(id, false, 'unexpected success');
  } catch (e) {
    if (!e.code) throw e;
    check(id, e.code === code, 'SQLSTATE ' + e.code + ' expected ' + code);
  }
}
const local = (t, tenant, row) => add(t, { tenant_id: tenant, ...row });
let dbver = null;
try {
  check('migrations_applied', (await count('_prisma_migrations', 'finished_at IS NOT NULL')) >= 24);
  dbver = await scalar('SELECT version()');
  check(
    'table_count',
    Number(
      await scalar(
        "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name <> '_prisma_migrations'",
      ),
    ) === Object.keys(T).length,
  );
  let meta = JSON.parse(fs.readFileSync(root + '/schema/schema_summary.json'));
  check(
    'foreign_key_count',
    Number(
      await scalar(
        "SELECT count(*) FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace",
      ),
    ) === meta.foreign_keys,
  );
  check(
    'check_count',
    Number(
      await scalar(
        "SELECT count(*) FROM pg_constraint WHERE contype='c' AND connamespace='public'::regnamespace",
      ),
    ) === meta.checks,
  );
  check(
    'RLS_table_count',
    Number(
      await scalar(
        "SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r' AND relrowsecurity AND relforcerowsecurity",
      ),
    ) === meta.tenant_rls_tables,
  );
  const rel = await add('catalog_releases', {
    version: '1.5',
    archive_sha256: seed.archive_sha,
    seed_sha256: seed.strict_sha,
    manifest: seed.manifest,
    state: 'STAGED',
  });
  await db.exec('BEGIN');
  for (let t of seed.order) {
    for (let r of seed.data[t]) {
      await insert(t, r);
      await add('catalog_release_records', {
        release_id: rel,
        source_table: t,
        source_key: r.id,
        payload: r,
        row_sha256: hash(r),
        disposition: 'STRICT',
      });
    }
    check('seed_' + t, (await count(t)) === seed.data[t].length, seed.data[t].length);
  }
  // Quarantine is never imported; separate synthetic review row verifies access denial.
  await add('catalog_review_items', {
    release_id: rel,
    category: 'GAP',
    source_key: 'synthetic',
    reason: 'synthetic test',
    payload: { synthetic: true },
    state: 'OPEN',
  });
  // Approved release only after checks. No real actor/grant/tenant activation produced by import.
  await db.exec('COMMIT');
  check('seed_source_rows', (await count('catalog_release_records')) === 506);
  check('only_synthetic_review', (await count('catalog_review_items')) === 1);
  check(
    'seed_does_not_activate',
    (await count('tenants')) === 0 &&
      (await count('program_offerings')) === 0 &&
      (await count('members')) === 0 &&
      (await count('subject_offerings')) === 0,
  );
  check(
    'seed_unknown_department_preserved',
    (await count('college_programs', 'department_id IS NULL')) === 143,
  );
  check(
    'seed_unknown_term_preserved',
    (await count('college_programs', "term_system='UNSPECIFIED'")) === 73,
  );
  check(
    'multiple_real_catalog_authorities',
    Number(
      await scalar(
        'SELECT count(*) FROM (SELECT college_id FROM college_programs GROUP BY college_id HAVING count(DISTINCT university_id)>1) x',
      ),
    ) === 3,
  );
  // Metadata structural parity with source rows, canonical compare by fields (date normalizing).
  let drift = 0;
  for (let t of seed.order) {
    for (let r of seed.data[t]) {
      let d = await one('SELECT * FROM ' + t + ' WHERE id=$1', [r.id]);
      for (let k of Object.keys(r)) {
        let a = d[k];
        if (a instanceof Date) a = a.toISOString().slice(0, 10);
        if (JSON.stringify(a) !== JSON.stringify(r[k])) drift++;
      }
    }
  }
  check('strict_seed_field_parity', drift === 0, 'mismatched fields ' + drift);
  const caps = JSON.parse(fs.readFileSync(root + '/api/permission_ceiling.json'));
  for (let r of caps.roles) await insert('roles', r);
  for (let r of caps.permissions) await insert('permissions', r);
  for (let r of caps.rolePermissions) await insert('role_permissions', r);
  check('seven_roles', (await count('roles')) === 7);
  check(
    'permission_ceiling_rows',
    (await count('role_permissions')) === caps.rolePermissions.length,
  );
  // entirely synthetic principals and teaching college entries. Seed data above is not modified.
  let user = {};
  for (let n of ['admin', 'reviewer', 'coord', 'teacher', 'student', 'other', 'outsider'])
    user[n] = await add('users', { display_name: 'SYNTHETIC ' + n });
  let fixtureSource = await add('data_sources', {
    url: 'https://synthetic.invalid/f03',
    title: 'Synthetic validation only',
    source_type: 'SYNTHETIC',
    retrieved_on: '2027-01-01',
    official: false,
  });
  let unis = seed.data.universities.slice(0, 2).map((r) => r.id);
  async function college(name) {
    let id = randomUUID();
    let row = {
      ...seed.data.colleges[0],
      id,
      key: 'SYN-' + name,
      official_name: 'Synthetic Fixture ' + name,
      short_name: 'SYN-' + name,
      source_id: fixtureSource,
      official_identifier: null,
      group_id: null,
      establishment_address_source_id: null,
      dte_identity_source_id: null,
      remarks: 'TEST ONLY',
    };
    await insert('colleges', row);
    await insert('tenants', {
      id,
      state: 'ACTIVE',
      activated_by: user.admin,
      activated_at: '2027-01-01T00:00:00Z',
    });
    return id;
  }
  const A = await college('A'),
    B = await college('B');
  async function catalogProgram(tenant, uni, tag) {
    let aff = await add('college_affiliations', {
      college_id: tenant,
      university_id: uni,
      relationship_type: 'AFFILIATED',
      scope: 'SYNTHETIC',
      document_session: '2026-27',
      verification_status: 'VERIFIED',
      source_id: fixtureSource,
      remarks: 'TEST ONLY',
    });
    return add('college_programs', {
      college_id: tenant,
      university_id: uni,
      affiliation_id: aff,
      course_id: seed.data.courses[0].id,
      department_id: null,
      specialization_id: null,
      source_program_name: 'Synthetic ' + tag,
      academic_session: '2026-27',
      duration_years: null,
      term_system: 'UNSPECIFIED',
      published_intake: null,
      intake_basis: null,
      program_status: 'OFFERED_CATALOG',
      verification_status: 'VERIFIED',
      source_id: fixtureSource,
      verification_date: '2027-01-01',
      remarks: 'TEST ONLY',
    });
  }
  const pA = await catalogProgram(A, unis[0], 'SEM'),
    pY = await catalogProgram(A, unis[1], 'YEAR'),
    pB = await catalogProgram(B, unis[0], 'OTHER');
  check(
    'same_college_two_authorities',
    Number(
      await scalar(
        'SELECT count(DISTINCT university_id) FROM college_programs WHERE college_id=$1',
        [A],
      ),
    ) === 2,
  );
  let ma = {};
  for (let n of ['admin', 'reviewer', 'coord', 'teacher', 'student', 'other'])
    ma[n] = await local('members', A, {
      user_id: user[n],
      institution_code: 'SYN-' + n,
      status: 'ACTIVE',
      joined_on: '2026-07-01',
    });
  let mb = await local('members', B, {
    user_id: user.outsider,
    institution_code: 'SYN-out',
    status: 'ACTIVE',
    joined_on: '2026-07-01',
  });
  let dep = await local('academic_departments', A, {
      code: 'SYN-AI',
      name: 'Synthetic AIML',
      state: 'ACTIVE',
    }),
    depB = await local('academic_departments', B, {
      code: 'SYN-OTHER',
      name: 'Synthetic other',
      state: 'ACTIVE',
    });
  await deny(
    'cross_tenant_department_fk',
    () =>
      local('faculty_profiles', A, { member_id: ma.teacher, department_id: depB, state: 'ACTIVE' }),
    '23503',
  );
  let teacher = await local('faculty_profiles', A, {
      member_id: ma.teacher,
      department_id: dep,
      state: 'ACTIVE',
    }),
    student = await local('student_profiles', A, {
      member_id: ma.student,
      registration_code: 'SYN-1',
      state: 'ACTIVE',
    }),
    other = await local('student_profiles', A, {
      member_id: ma.other,
      registration_code: 'SYN-2',
      state: 'ACTIVE',
    });
  let outStudent = await local('student_profiles', B, {
    member_id: mb,
    registration_code: 'SYN-out',
    state: 'ACTIVE',
  });
  const program = async (cat, mode, code) =>
    local('program_offerings', A, {
      catalog_program_id: cat,
      department_id: dep,
      program_code: code,
      term_system: mode,
      duration_years: mode === 'SEMESTER' ? 4 : 3,
      term_count: mode === 'SEMESTER' ? 8 : 3,
      effective_from: '2026-07-01',
      evidence_uri: 'https://synthetic.invalid/confirm',
      confirmed_by: user.admin,
      state: 'ACTIVE',
    });
  let ps = await program(pA, 'SEMESTER', 'SYN-BTECH'),
    py = await program(pY, 'YEARLY', 'SYN-BSC');
  await deny(
    'foreign_catalog_program',
    () =>
      local('program_offerings', A, {
        catalog_program_id: pB,
        department_id: dep,
        program_code: 'WRONG',
        term_system: 'YEARLY',
        duration_years: 3,
        term_count: 3,
        effective_from: '2026-07-01',
        evidence_uri: 'https://synthetic.invalid',
        confirmed_by: user.admin,
        state: 'ACTIVE',
      }),
    '23503',
  );
  let s0 = await local('academic_sessions', A, {
      label: '2025-26',
      starts_on: '2025-07-01',
      ends_on: '2026-06-30',
      state: 'CLOSED',
    }),
    s1 = await local('academic_sessions', A, {
      label: '2026-27',
      starts_on: '2026-07-01',
      ends_on: '2027-06-30',
      state: 'ACTIVE',
    });
  let co = await local('cohorts', A, {
      program_id: ps,
      admission_session_id: s0,
      code: 'SYN-25',
      state: 'ACTIVE',
    }),
    cy = await local('cohorts', A, {
      program_id: py,
      admission_session_id: s0,
      code: 'SYN-Y25',
      state: 'ACTIVE',
    });
  const curr = async (p) =>
    local('curriculum_versions', A, {
      program_id: p,
      version_label: 'SYN-1',
      effective_from: '2026-07-01',
      state: 'PUBLISHED',
      created_by: user.coord,
      approved_by: user.reviewer,
      approved_at: '2026-07-01T00:00:00Z',
    });
  let cv = await curr(ps),
    vy = await curr(py);
  let term = await local('cohort_terms', A, {
    cohort_id: co,
    program_id: ps,
    session_id: s1,
    curriculum_id: cv,
    year_no: 2,
    term_no: 3,
    starts_on: '2026-07-01',
    ends_on: '2026-12-31',
    state: 'ACTIVE',
  });
  let annual = await local('cohort_terms', A, {
    cohort_id: cy,
    program_id: py,
    session_id: s1,
    curriculum_id: vy,
    year_no: 2,
    term_no: 2,
    starts_on: '2026-07-01',
    ends_on: '2027-06-30',
    state: 'ACTIVE',
  });
  check('semester_and_yearly', !!term && !!annual);
  await deny(
    'invalid_year_term',
    () =>
      local('cohort_terms', A, {
        cohort_id: co,
        program_id: ps,
        session_id: s1,
        curriculum_id: cv,
        year_no: 4,
        term_no: 3,
        starts_on: '2026-07-01',
        ends_on: '2026-12-31',
        state: 'ACTIVE',
      }),
    '23514',
  );
  let sec = await local('sections', A, {
      cohort_term_id: term,
      cohort_id: co,
      code: '1',
      state: 'ACTIVE',
    }),
    ysec = await local('sections', A, {
      cohort_term_id: annual,
      cohort_id: cy,
      code: '1',
      state: 'ACTIVE',
    });
  let gr = await add('role_grants', {
    user_id: user.coord,
    role_code: 'COORDINATOR',
    tenant_id: A,
    section_id: sec,
    starts_at: '2026-07-01T00:00:00Z',
    granted_by: user.admin,
    approved_by: user.reviewer,
  });
  let granted = await insert('grant_permissions', {
    grant_id: gr,
    role_code: 'COORDINATOR',
    permission_code: 'mapping.manualSubject',
  });
  check('coordinator_grant', !!granted);
  await deny(
    'coordinator_no_platform_privilege',
    () =>
      insert('grant_permissions', {
        grant_id: gr,
        role_code: 'COORDINATOR',
        permission_code: 'tenant.activate',
      }),
    '23503',
  );
  await deny(
    'self_approved_grant',
    () =>
      add('role_grants', {
        user_id: user.coord,
        role_code: 'COORDINATOR',
        tenant_id: A,
        section_id: sec,
        starts_at: '2026-07-01T00:00:00Z',
        granted_by: user.admin,
        approved_by: user.admin,
      }),
    '23514',
  );
  let en = await local('enrollments', A, {
      student_id: student,
      cohort_id: co,
      admitted_on: '2025-07-01',
      state: 'ACTIVE',
    }),
    en2 = await local('enrollments', A, {
      student_id: other,
      cohort_id: co,
      admitted_on: '2025-07-01',
      state: 'ACTIVE',
    });
  await deny(
    'cross_tenant_enrollment',
    () =>
      local('enrollments', A, {
        student_id: outStudent,
        cohort_id: co,
        admitted_on: '2025-07-01',
        state: 'ACTIVE',
      }),
    '23503',
  );
  let se = await local('section_enrollments', A, {
      enrollment_id: en,
      section_id: sec,
      cohort_id: co,
      cohort_term_id: term,
      starts_on: '2026-07-01',
      state: 'ACTIVE',
    }),
    se2 = await local('section_enrollments', A, {
      enrollment_id: en2,
      section_id: sec,
      cohort_id: co,
      cohort_term_id: term,
      starts_on: '2026-07-01',
      state: 'ACTIVE',
    });
  await deny(
    'wrong_cohort_section',
    () =>
      local('section_enrollments', A, {
        enrollment_id: en,
        section_id: ysec,
        cohort_id: co,
        cohort_term_id: annual,
        starts_on: '2026-07-01',
        state: 'ACTIVE',
      }),
    '23503',
  );
  // Coordinator draft of five actual synthetic subject proposals + teachers; independent reviewer confirms and publishes.
  let map = await local('mapping_versions', A, {
    section_id: sec,
    revision: 1,
    state: 'DRAFT',
    created_by: user.coord,
  });
  let subjectOff = [],
    subEn = [],
    subEn2 = [];
  for (let i = 1; i <= 5; i++) {
    let proposal = await local('mapping_subject_proposals', A, {
      mapping_id: map,
      code: 'SYN-' + i,
      title: 'Synthetic subject ' + i,
      kind: 'THEORY',
      requirement: 'MANDATORY',
      state: 'PROPOSED',
    });
    await local('mapping_teacher_proposals', A, {
      subject_proposal_id: proposal,
      faculty_id: teacher,
      assignment_kind: 'PRIMARY',
      starts_on: '2026-07-01',
    });
    let subj = await local('subjects', A, {
      code: 'SYN-' + i,
      title: 'Synthetic subject ' + i,
      department_id: dep,
      state: 'ACTIVE',
    });
    let cs = await local('curriculum_subjects', A, {
      curriculum_id: cv,
      subject_id: subj,
      term_no: 3,
      kind: 'THEORY',
      requirement: 'MANDATORY',
    });
    await db.query(
      "UPDATE mapping_subject_proposals SET state='CONFIRMED',confirmed_curriculum_subject_id=$1 WHERE id=$2",
      [cs, proposal],
    );
    let o = await local('subject_offerings', A, {
      section_id: sec,
      mapping_id: map,
      curriculum_subject_id: cs,
      state: 'ACTIVE',
    });
    subjectOff.push(o);
    await local('teaching_assignments', A, {
      subject_offering_id: o,
      faculty_id: teacher,
      assignment_kind: 'PRIMARY',
      starts_on: '2026-07-01',
      state: 'ACTIVE',
    });
    subEn.push(
      await local('subject_enrollments', A, {
        subject_offering_id: o,
        section_enrollment_id: se,
        section_id: sec,
        starts_on: '2026-07-01',
        state: 'ACTIVE',
      }),
    );
    subEn2.push(
      await local('subject_enrollments', A, {
        subject_offering_id: o,
        section_enrollment_id: se2,
        section_id: sec,
        starts_on: '2026-07-01',
        state: 'ACTIVE',
      }),
    );
  }
  await deny(
    'coordinator_no_self_publish',
    () =>
      db.query(
        "UPDATE mapping_versions SET state='PUBLISHED',reviewed_by=$1,reviewed_at=now(),published_at=now() WHERE id=$2",
        [user.coord, map],
      ),
    '23514',
  );
  await db.query(
    "UPDATE mapping_versions SET state='PUBLISHED',reviewed_by=$1,reviewed_at=now(),published_at=now() WHERE id=$2",
    [user.reviewer, map],
  );
  check(
    'manual_five_subjects',
    (await count('subject_offerings', 'mapping_id=$1', [map])) === 5 &&
      (await count('mapping_subject_proposals', "mapping_id=$1 AND state='CONFIRMED'", [map])) ===
        5,
  );
  await deny(
    'one_published_mapping',
    () =>
      local('mapping_versions', A, {
        section_id: sec,
        revision: 2,
        state: 'PUBLISHED',
        created_by: user.coord,
        reviewed_by: user.reviewer,
        reviewed_at: '2026-07-02T00:00:00Z',
        published_at: '2026-07-02T00:00:00Z',
      }),
    '23505',
  );
  // Promotion same batch, new term section, historical record remains.
  let term4 = await local('cohort_terms', A, {
    cohort_id: co,
    program_id: ps,
    session_id: s1,
    curriculum_id: cv,
    year_no: 2,
    term_no: 4,
    starts_on: '2027-01-01',
    ends_on: '2027-06-30',
    state: 'PLANNED',
  });
  let sec4 = await local('sections', A, {
    cohort_term_id: term4,
    cohort_id: co,
    code: '1',
    state: 'PLANNED',
  });
  await db.query("UPDATE section_enrollments SET ends_on='2026-12-31',state='ENDED' WHERE id=$1", [
    se,
  ]);
  let promoted = await local('section_enrollments', A, {
    enrollment_id: en,
    section_id: sec4,
    cohort_id: co,
    cohort_term_id: term4,
    starts_on: '2027-01-01',
    state: 'ACTIVE',
  });
  check(
    'promotion_preserves_batch_history',
    (await count('section_enrollments', 'enrollment_id=$1', [en])) === 2 && !!promoted,
  );
  // Historical exam uses effective roster dates, not current section. Five subjects weighted 3/4=75.
  let ap = await local('attendance_policies', A, {
    program_id: ps,
    revision: 1,
    threshold_pct: 75,
    zero_held_rule: 'INCOMPLETE',
    state: 'PUBLISHED',
    created_by: user.coord,
    approved_by: user.reviewer,
    effective_from: '2026-07-01',
  });
  let attPeriod;
  for (let i = 0; i < 5; i++) {
    let reg = await local('attendance_registers', A, {
      subject_offering_id: subjectOff[i],
      policy_id: ap,
      mode: 'MONTHLY',
      state: 'OPEN',
    });
    let per = await local('attendance_periods', A, {
      register_id: reg,
      subject_offering_id: subjectOff[i],
      starts_at: '2026-07-01T00:00:00+05:30',
      ends_at: '2026-08-01T00:00:00+05:30',
      planned_held: 4,
      state: 'RECORDED',
    });
    if (i === 0) attPeriod = per;
    for (let [sub, a] of [
      [subEn[i], 3],
      [subEn2[i], 2],
    ])
      await local('attendance_entries', A, {
        period_id: per,
        subject_offering_id: subjectOff[i],
        subject_enrollment_id: sub,
        revision: 1,
        attended: a,
        held: 4,
        record_state: 'RECORDED',
        decision: 'ACCEPTED',
        recorded_by: user.teacher,
      });
    await db.query(
      "UPDATE attendance_registers SET state='CLOSED',closed_by=$1,closed_at=now() WHERE id=$2",
      [user.reviewer, reg],
    );
  }
  await deny(
    'attendance_excess',
    () =>
      local('attendance_entries', A, {
        period_id: attPeriod,
        subject_offering_id: subjectOff[0],
        subject_enrollment_id: subEn[0],
        revision: 2,
        attended: 4,
        held: 5,
        record_state: 'RECORDED',
        decision: 'ACCEPTED',
        recorded_by: user.teacher,
      }),
    '23514',
  );
  await deny(
    'attendance_wrong_subject',
    () =>
      local('attendance_entries', A, {
        period_id: attPeriod,
        subject_offering_id: subjectOff[0],
        subject_enrollment_id: subEn[1],
        revision: 2,
        attended: 3,
        held: 4,
        record_state: 'RECORDED',
        decision: 'ACCEPTED',
        recorded_by: user.teacher,
      }),
    '23503',
  );
  let scheme = await local('assessment_schemes', A, {
    subject_offering_id: subjectOff[0],
    revision: 1,
    state: 'DRAFT',
    created_by: user.teacher,
  });
  let assessment = await local('assessments', A, {
    scheme_id: scheme,
    subject_offering_id: subjectOff[0],
    code: 'SYN-MID',
    title: 'Synthetic midterm',
    max_score: 50,
    weight_pct: 100,
    required: true,
  });
  await deny(
    'marks_over_max',
    () =>
      local('mark_entries', A, {
        assessment_id: assessment,
        subject_offering_id: subjectOff[0],
        subject_enrollment_id: subEn[0],
        revision: 1,
        score: 51,
        mark_state: 'SCORED',
        publication_state: 'DRAFT',
        recorded_by: user.teacher,
      }),
    '23514',
  );
  await local('mark_entries', A, {
    assessment_id: assessment,
    subject_offering_id: subjectOff[0],
    subject_enrollment_id: subEn[0],
    revision: 1,
    score: 38,
    mark_state: 'SCORED',
    publication_state: 'DRAFT',
    recorded_by: user.teacher,
  });
  await local('mark_entries', A, {
    assessment_id: assessment,
    subject_offering_id: subjectOff[0],
    subject_enrollment_id: subEn[0],
    revision: 2,
    score: 38,
    mark_state: 'SCORED',
    publication_state: 'PUBLISHED',
    recorded_by: user.teacher,
    published_by: user.reviewer,
    published_at: '2026-09-01T00:00:00Z',
  });
  check(
    'marks_draft_history',
    (await count('mark_entries', 'assessment_id=$1', [assessment])) === 2,
  );
  let task = await local('tasks', A, {
    subject_offering_id: subjectOff[0],
    state: 'PUBLISHED',
    created_by: user.teacher,
  });
  let tv = await local('task_versions', A, {
    task_id: task,
    revision: 1,
    title: 'Synthetic lab',
    instructions: 'Synthetic only',
    required: true,
    kind: 'FILE',
    opens_at: '2026-07-01T00:00:00Z',
    due_at: '2026-08-01T00:00:00Z',
    allow_resubmission: true,
    published_at: '2026-07-01T00:00:00Z',
    created_by: user.teacher,
  });
  let f = await local('file_assets', A, {
    object_key: 'SYN/staged',
    original_name: 'sample.pdf',
    state: 'STAGED',
    created_by: user.student,
    intent_type: 'SUBMISSION',
    intent_resource_id: task,
  });
  let a1 = await local('submission_attempts', A, {
    task_id: task,
    task_version_id: tv,
    subject_offering_id: subjectOff[0],
    subject_enrollment_id: subEn[0],
    attempt_no: 1,
    submitted_by: user.student,
    submitted_at: '2026-07-20T00:00:00Z',
    kind: 'FILE',
  });
  await deny(
    'dirty_file_attach',
    () => local('submission_files', A, { attempt_id: a1, file_id: f }),
    '23514',
  );
  await db.query(
    "UPDATE file_assets SET state='CLEAN',sha256=$1,media_type='application/pdf',size_bytes=10,scanned_at=now() WHERE id=$2",
    [hash('synthetic'), f],
  );
  await local('submission_files', A, { attempt_id: a1, file_id: f });
  await local('submission_reviews', A, {
    attempt_id: a1,
    revision: 1,
    reviewed_by: user.teacher,
    decision: 'RETURNED',
    feedback: 'synthetic correction',
  });
  let a2 = await local('submission_attempts', A, {
    task_id: task,
    task_version_id: tv,
    subject_offering_id: subjectOff[0],
    subject_enrollment_id: subEn[0],
    attempt_no: 2,
    submitted_by: user.student,
    submitted_at: '2026-07-22T00:00:00Z',
    kind: 'FILE',
  });
  await local('submission_files', A, { attempt_id: a2, file_id: f });
  await local('submission_reviews', A, {
    attempt_id: a2,
    revision: 1,
    reviewed_by: user.teacher,
    decision: 'ACCEPTED',
  });
  check(
    'submission_attempt_history',
    (await count('submission_attempts', 'task_id=$1', [task])) === 2 &&
      (await count('submission_reviews', 'attempt_id=$1', [a1])) === 1,
  );
  let cp = await local('clearance_policies', A, {
    program_id: ps,
    attendance_policy_id: ap,
    revision: 1,
    requires_marks: false,
    min_marks_pct: null,
    allow_exceptions: false,
    state: 'PUBLISHED',
    created_by: user.coord,
    approved_by: user.reviewer,
  });
  let ex = await local('exam_cycles', A, {
    cohort_term_id: term,
    program_id: ps,
    policy_id: cp,
    label: 'Synthetic exam',
    opens_at: '2026-12-01T00:00:00Z',
    closes_at: '2027-01-15T00:00:00Z',
    state: 'OPEN',
  });
  let case1 = await local('exam_cases', A, {
      exam_cycle_id: ex,
      cohort_term_id: term,
      section_enrollment_id: se,
      state: 'OPEN',
    }),
    case2 = await local('exam_cases', A, {
      exam_cycle_id: ex,
      cohort_term_id: term,
      section_enrollment_id: se2,
      state: 'OPEN',
    });
  for (let i = 0; i < 5; i++) {
    let req = await local('case_requirements', A, {
      case_id: case1,
      section_enrollment_id: se,
      subject_enrollment_id: subEn[i],
      required: true,
    });
    await local('subject_signoffs', A, {
      requirement_id: req,
      revision: 1,
      actor_id: user.teacher,
      decision: 'SIGNED',
    });
    let req2 = await local('case_requirements', A, {
      case_id: case2,
      section_enrollment_id: se2,
      subject_enrollment_id: subEn2[i],
      required: true,
    });
    await local('subject_signoffs', A, {
      requirement_id: req2,
      revision: 1,
      actor_id: user.teacher,
      decision: 'SIGNED',
    });
  }
  // Reference synthetic evaluator; not an implementation of F04. Uses completed applicable fixture periods and latest revisions.
  async function evaluate(se, caseId) {
    let r = await one(
      "SELECT sum(a.attended)::int attended,sum(a.held)::int held,count(*)::int periods FROM attendance_entries a JOIN subject_enrollments s ON s.id=a.subject_enrollment_id WHERE s.section_enrollment_id=$1 AND a.decision='ACCEPTED'",
      [se],
    );
    let sig = await count(
      'subject_signoffs',
      "requirement_id IN (SELECT id FROM case_requirements WHERE case_id=$1) AND decision='SIGNED'",
      [caseId],
    );
    let accepted =
      se ===
        (await one('SELECT section_enrollment_id FROM exam_cases WHERE id=$1', [case1]))
          .section_enrollment_id &&
      (await count('submission_reviews', "attempt_id=$1 AND decision='ACCEPTED'", [a2])) === 1;
    return {
      attended: r.attended,
      held: r.held,
      periods: r.periods,
      signed: sig,
      accepted,
      ready:
        r.held > 0 && r.attended * 100 >= r.held * 75 && r.periods === 5 && sig === 5 && accepted,
    };
  }
  let eval1 = await evaluate(se, case1),
    eval2 = await evaluate(se2, case2);
  check(
    'weighted_exact_75_ready',
    eval1.ready && eval1.attended === 15 && eval1.held === 20,
    JSON.stringify(eval1),
  );
  check(
    'below_threshold_blocked',
    !eval2.ready && eval2.attended === 10 && eval2.held === 20,
    JSON.stringify(eval2),
  );
  let blocked = await local('clearance_decisions', A, {
    case_id: case2,
    revision: 1,
    decision: 'BLOCKED',
    actor_id: user.coord,
    policy_id: cp,
    snapshot: eval2,
    snapshot_hash: hash(eval2),
  });
  await deny(
    'blocked_cannot_forward',
    () =>
      local('forwarding_events', A, {
        case_id: case2,
        decision_id: blocked,
        actor_id: user.coord,
        reference: 'TEST',
        forwarded_at: '2027-01-01T00:00:00Z',
      }),
    '23514',
  );
  await db.query(
    "UPDATE exam_cases SET state='APPROVED',version=version+1 WHERE id=$1 AND version=1",
    [case1],
  );
  let dec = await local('clearance_decisions', A, {
    case_id: case1,
    revision: 1,
    decision: 'APPROVED',
    actor_id: user.coord,
    policy_id: cp,
    snapshot: eval1,
    snapshot_hash: hash(eval1),
    document_ref: 'SYNTHETIC-APPROVED',
  });
  let fw = await local('forwarding_events', A, {
    case_id: case1,
    decision_id: dec,
    actor_id: user.coord,
    reference: 'SYNTHETIC-RECEIPT',
    forwarded_at: '2027-01-01T00:00:00Z',
  });
  check('approved_manual_forward', !!fw);
  await deny(
    'duplicate_forward',
    () =>
      local('forwarding_events', A, {
        case_id: case1,
        decision_id: dec,
        actor_id: user.coord,
        reference: 'DUP',
        forwarded_at: '2027-01-01T00:00:00Z',
      }),
    '23505',
  );
  // RLS under non-owner runtime. No scope default; valid only transaction-local set_config from trusted gateway.
  await db.exec('SET ROLE cc_tenant_runtime');
  check('rls_default_deny', (await count('members')) === 0);
  await db.query("SELECT set_config('app.tenant_id',$1,false)", [A]);
  check('rls_tenant_a', (await count('members')) === 6);
  check('rls_cross_tenant_read', (await count('members', 'tenant_id=$1', [B])) === 0);
  await deny(
    'rls_cross_tenant_write',
    () => local('academic_departments', B, { code: 'WRONG', name: 'Test', state: 'ACTIVE' }),
    '42501',
  );
  await deny('rls_quarantine_inaccessible', () => count('catalog_review_items'), '42501');
  await deny('rls_global_users_inaccessible', () => count('users'), '42501');
  await deny(
    'append_only_runtime',
    () => db.query("UPDATE submission_attempts SET kind='PHYSICAL' WHERE id=$1", [a1]),
    '42501',
  );
  await db.query("SELECT set_config('app.tenant_id',$1,false)", [B]);
  check('rls_tenant_b', (await count('members')) === 1);
  await db.exec('RESET ROLE');
  // transaction compare-and-swap (sequential stale version, not 20 concurrent connections).
  let changed = await db.query(
    'UPDATE exam_cases SET version=version+1 WHERE id=$1 AND version=2 RETURNING version',
    [case1],
  );
  let stale = await db.query(
    'UPDATE exam_cases SET version=version+1 WHERE id=$1 AND version=2 RETURNING version',
    [case1],
  );
  check('version_stale_guard', changed.rows.length === 1 && stale.rows.length === 0);
  let idem = {
    actor_id: user.coord,
    grant_id: gr,
    route: 'cases.approve',
    key: 'SYN-idem',
    request_hash: hash('test'),
    response_status: 200,
    result_ref: case1,
    expires_at: '2027-01-02T00:00:00Z',
  };
  await local('idempotency_keys', A, idem);
  await deny('duplicate_idempotency_key', () => local('idempotency_keys', A, idem), '23505');
  // Verify real transaction-local context is erased at COMMIT, not a pooled session setting.
  await db.exec('BEGIN; SET LOCAL ROLE cc_tenant_runtime;');
  await db.query("SELECT set_config('app.tenant_id',$1,true)", [A]);
  check('transaction_scope', (await count('members')) === 6);
  await db.exec('ROLLBACK');
  await db.exec('RESET app.tenant_id; SET ROLE cc_tenant_runtime');
  check('scope_reset_deny', (await count('members')) === 0);
  await db.exec('RESET ROLE');
  const ncols = Number(
    await scalar(
      "SELECT count(*) FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema,table_name) WHERE c.table_schema='public' AND c.table_name <> '_prisma_migrations' AND t.table_type='BASE TABLE'",
    ),
  );
  check('column_count', ncols === meta.columns, '' + ncols);
  const uniq = Number(
    await scalar(
      "SELECT count(*) FROM pg_constraint WHERE contype='u' AND connamespace='public'::regnamespace",
    ),
  );
  check('unique_count', uniq === meta.unique_constraints, '' + uniq);
  const idx = Number(
    await scalar(
      "SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname LIKE 'ix_%'",
    ),
  );
  check('index_count', idx === meta.indexes_nonunique, '' + idx);
  const c2 = new Client({ connectionString: process.env.F05_TEST_DATABASE_URL });
  await c2.connect();
  try {
    await db.exec('BEGIN');
    await db.query('UPDATE exam_cases SET version=version+1 WHERE id=$1', [case1]);
    const race = c2.query(
      'UPDATE exam_cases SET version=version+1 WHERE id=$1 AND version=3 RETURNING version',
      [case1],
    );
    await db.exec('COMMIT');
    check('concurrent_stale_write', (await race).rowCount === 0);
    await db.exec('BEGIN');
    await db.query("INSERT INTO users(id,display_name) VALUES ($1,'rollback-only')", [
      randomUUID(),
    ]);
    await db.exec('ROLLBACK');
    check('atomic_rollback', (await count('users', "display_name='rollback-only'")) === 0);
  } finally {
    await c2.end();
  }
  await deny(
    'immutable_owner_update',
    () => db.query("UPDATE submission_attempts SET kind='PHYSICAL' WHERE id=$1", [a1]),
    '23514',
  );
  await db.exec('BEGIN; CREATE TABLE f05_failed_migration_probe(id integer)');
  await deny('failed_migration_transaction', () => db.query('SELECT 1/0'), '22012');
  await db.exec('ROLLBACK');
  check(
    'failed_ddl_rolled_back',
    (await scalar("SELECT to_regclass('public.f05_failed_migration_probe')")) === null,
  );
  // Independently connect with a real NOINHERIT application login (not owner SET ROLE).
  const login = 'cc_test_' + randomUUID().replaceAll('-', '');
  const password = randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
  await db.exec(
    `CREATE ROLE ${login} LOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS PASSWORD '${password}'`,
  );
  await db.exec(`GRANT cc_tenant_runtime TO ${login}`);
  const loginUrl = new URL(process.env.F05_TEST_DATABASE_URL);
  loginUrl.username = login;
  loginUrl.password = password;
  const tenantDb = createTenantDatabase(loginUrl.href);
  try {
    const reads = await Promise.all([
      tenantDb.transaction(A, (tx) => tx.members.count()),
      tenantDb.transaction(B, (tx) => tx.members.count()),
    ]);
    check('prisma_real_login_isolation', reads[0] === 6 && reads[1] === 1);
    check('prisma_scope_reuse', (await tenantDb.transaction(B, (tx) => tx.members.count())) === 1);
    const direct = new Client({ connectionString: loginUrl.href });
    await direct.connect();
    try {
      await direct.query('BEGIN; SET LOCAL ROLE cc_tenant_runtime');
      check(
        'runtime_login_no_scope',
        (await direct.query('SELECT count(*)::int AS n FROM members')).rows[0].n === 0,
      );
      await direct.query('ROLLBACK');
      await deny(
        'runtime_login_cannot_escalate',
        () => direct.query('SET ROLE cc_identity_runtime'),
        '42501',
      );
    } finally {
      await direct.end();
    }
  } finally {
    await tenantDb.close();
    await db.exec(`DROP ROLE ${login}`);
  }
  const dryRun = planLegacyCrosswalk([
    { table: 'people', key: 'synthetic-1', payload: { fixture: true } },
    { table: 'clearance_records', key: 'demo', payload: { fixture: true } },
  ]);
  const runId = await add('migration_runs', {
    source_hash: dryRun.source_hash,
    state: 'DRY_RUN',
    counts: dryRun.counts,
  });
  await db.exec('SET ROLE cc_migration_runtime');
  try {
    for (const e of dryRun.entries) await add('migration_crosswalk', { run_id: runId, ...e });
    check('crosswalk_reconciled', (await count('migration_crosswalk', 'run_id=$1', [runId])) === 2);
    await deny('migration_role_cannot_read_users', () => count('users'), '42501');
  } finally {
    await db.exec('RESET ROLE');
  }
  // Plan evidence on actual fixture; no production-scale latency claim.
  const plan = await one(
    'EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) SELECT * FROM subject_enrollments WHERE tenant_id=$1 AND section_enrollment_id=$2',
    [A, se],
  );
  check('query_plan', !!plan, JSON.stringify(plan).slice(0, 4000));
} catch (e) {
  results.push({ id: 'ABORT', pass: false, detail: String(e.message), sqlstate: e.code || null });
  process.exitCode = 1;
} finally {
  await client.end();
}
const report = {
  status: results.every((x) => x.pass) ? 'PASS' : 'FAIL',
  engine: dbver,
  checks: results.length,
  passed: results.filter((x) => x.pass).length,
  results,
  limitations: [
    'Native network PostgreSQL disposable database. Published strict seed is only a temporary test fixture; quarantine never imported.',
    'Synthetic evaluator is not production clearance or F07 resource authorization.',
    'RLS tenant boundary assumes trusted gateway context; no arbitrary SQL from end users.',
  ],
};
if (process.env.F05_REPORT_PATH)
  fs.writeFileSync(process.env.F05_REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
console.log(
  JSON.stringify(
    {
      status: report.status,
      checks: report.checks,
      passed: report.passed,
      failed: results.filter((x) => !x.pass),
    },
    null,
    2,
  ),
);
