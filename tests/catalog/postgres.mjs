import assert from 'node:assert/strict';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { loadBundle } from '../../scripts/catalog/bundle.mjs';
import { stageCatalog, publishCatalog, reviewCatalogItem } from '../../scripts/catalog/import.mjs';
import { rowHash, canonical } from '../../scripts/catalog/canonical.mjs';
import { order } from '../../scripts/catalog/schema.mjs';
import { createCatalogRepository } from '@clearcampus/database';
import { createApp } from '../../apps/api/dist/app.js';
import { readApiEnv } from '@clearcampus/validation';
const urls = {
  admin: process.env.F06_TEST_DATABASE_URL,
  stager: process.env.F06_STAGER_URL,
  publisher: process.env.F06_PUBLISHER_URL,
  reader: process.env.F06_READER_URL,
};
assert(/^\/cc_f06_test_[a-f0-9]+$/.test(new URL(urls.admin).pathname));
const db = new pg.Client({ connectionString: urls.admin });
await db.connect();
const repository = createCatalogRepository(urls.reader);
const a = randomUUID(),
  b = randomUUID(),
  invalid = randomUUID();
const bundle = loadBundle(),
  checks = [];
const pass = (name, condition = true) => {
  assert(condition, name);
  checks.push(name);
  console.log('PASS', name);
};
const rows = async (q, p) => (await db.query(q, p)).rows;
const scalar = async (q, p) => Object.values((await rows(q, p))[0])[0];
async function rejectRole(url, role, sql, args = []) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('SET ROLE ' + role);
    await assert.rejects(client.query(sql, args));
  } finally {
    await client.end();
  }
}
let server;
try {
  await db.query(
    "INSERT INTO users(id,display_name) VALUES($1,'Synthetic stager'),($2,'Synthetic publisher'),($3,'Synthetic unauthorized')",
    [a, b, invalid],
  );
  await db.query("INSERT INTO roles(code,label) VALUES('SUPER_ADMIN','Super Admin')");
  for (const u of [a, b])
    await db.query(
      "INSERT INTO role_grants(user_id,role_code,starts_at,granted_by,approved_by) VALUES($1,'SUPER_ADMIN',now()-interval '1 day',$2,$3)",
      [u, a, b],
    );
  await assert.rejects(stageCatalog(urls.stager, bundle, invalid));
  pass('unauthorized actor cannot stage');
  const staged = await Promise.all([
    stageCatalog(urls.stager, bundle, a),
    stageCatalog(urls.stager, bundle, a),
  ]);
  pass('concurrent stage exactly one import', staged.filter((r) => !r.idempotent).length === 1);
  pass(
    'staged records and quarantine counts',
    Number(await scalar('SELECT count(*) FROM catalog_release_records')) === 506 &&
      Number(await scalar('SELECT count(*) FROM catalog_review_items')) === 954,
  );
  pass(
    'five resolved conflict records preserved',
    Number(
      await scalar(
        "SELECT count(*) FROM catalog_review_items WHERE category='CONFLICT' AND state='RESOLVED'",
      ),
    ) === 5,
  );
  pass(
    'no operational facts before publication',
    Number(await scalar('SELECT count(*) FROM colleges')) === 0 &&
      (await repository.list('institutions', { limit: 100 })).items.length === 0,
  );
  await assert.rejects(publishCatalog(urls.publisher, bundle, a));
  pass('same actor cannot approve own release');
  await assert.rejects(publishCatalog(urls.publisher, bundle, invalid));
  pass('unauthorized actor cannot publish');
  await rejectRole(
    urls.stager,
    'cc_catalog_maintainer',
    "UPDATE catalog_releases SET state='APPROVED'",
  );
  await rejectRole(
    urls.stager,
    'cc_catalog_maintainer',
    "INSERT INTO states(id,name,country,state_code) VALUES(gen_random_uuid(),'Fake','India','FAKE')",
  );
  await rejectRole(urls.reader, 'cc_catalog_reader', 'SELECT * FROM catalog_review_items');
  await rejectRole(urls.reader, 'cc_catalog_reader', 'SELECT * FROM colleges');
  await rejectRole(
    urls.reader,
    'cc_catalog_reader',
    "UPDATE cc_public_colleges SET official_name='bad'",
  );
  await rejectRole(urls.stager, 'cc_catalog_maintainer', 'SELECT cc_publish_catalog($1,$2,$3)', [
    bundle.manifest.release,
    bundle.seedSha,
    b,
  ]);
  pass('raw data, quarantine, writes and publication bypass denied');
  const publication = await Promise.all([
    publishCatalog(urls.publisher, bundle, b),
    publishCatalog(urls.publisher, bundle, b),
  ]);
  pass(
    'concurrent publication activates once',
    publication.filter((r) => r.processed === 506).length === 1 &&
      publication.filter((r) => r.idempotent).length === 1,
  );
  for (const t of order) {
    const actual = await rows('SELECT to_jsonb(x) AS payload FROM ' + t + ' x ORDER BY id');
    const expected = [...bundle.data[t]].sort((x, y) => x.id.localeCompare(y.id));
    assert.equal(canonical(actual.map((r) => r.payload)), canonical(expected), t + ' field parity');
    pass(t + ' exact ' + expected.length + ' rows');
  }
  pass(
    'no university/college tenant, students, subjects or offerings activated',
    Number(await scalar('SELECT count(*) FROM tenants')) === 0 &&
      Number(await scalar('SELECT count(*) FROM program_offerings')) === 0 &&
      Number(await scalar('SELECT count(*) FROM members')) === 0 &&
      Number(await scalar('SELECT count(*) FROM subject_offerings')) === 0,
  );
  pass(
    'release audit event once',
    Number(
      await scalar("SELECT count(*) FROM platform_audit_events WHERE action='CATALOG_PUBLISHED'"),
    ) === 1,
  );
  const again = await stageCatalog(urls.stager, loadBundle({ format: 'csv' }), a);
  pass('CSV repeat is exact no-op', again.idempotent);
  const collision = structuredClone(bundle);
  collision.seedSha = '0'.repeat(64);
  await assert.rejects(stageCatalog(urls.stager, collision, a));
  pass('same version different hash rejected');
  const [review] = await rows(
    "SELECT id,version FROM catalog_review_items WHERE state='OPEN' LIMIT 1",
  );
  assert.equal(
    await reviewCatalogItem(
      urls.publisher,
      b,
      review.id,
      1,
      'IN_REVIEW',
      'https://example.invalid/synthetic',
      'Synthetic review test',
    ),
    2,
  );
  await assert.rejects(
    reviewCatalogItem(
      urls.publisher,
      b,
      review.id,
      1,
      'RESOLVED',
      'https://example.invalid/synthetic',
      'Stale version',
    ),
  );
  assert.equal(
    await reviewCatalogItem(
      urls.publisher,
      b,
      review.id,
      2,
      'RESOLVED',
      'https://example.invalid/synthetic',
      'Synthetic resolution',
    ),
    3,
  );
  assert.equal(await scalar('SELECT count(*)::int FROM catalog_review_events'), 2);
  pass('quarantine decisions append history with optimistic version, never promote');
  const strict = await repository.list('programs', { limit: 100 });
  const page2 = await repository.list('programs', { limit: 100, cursor: strict.nextCursor });
  const page3 = await repository.list('programs', { limit: 100, cursor: page2.nextCursor });
  pass(
    'keyset pagination 215 unique observations',
    new Set([...strict.items, ...page2.items, ...page3.items].map((r) => r.id)).size === 215 &&
      page3.nextCursor === null,
  );
  const associations = new Map();
  for (const p of bundle.data.college_programs)
    if (p.university_id) {
      if (!associations.has(p.college_id)) associations.set(p.college_id, new Set());
      associations.get(p.college_id).add(p.university_id);
    }
  for (const [collegeId, authorities] of associations)
    if (authorities.size > 1)
      for (const authorityId of authorities) {
        const result = await repository.list('programs', { limit: 100, collegeId, authorityId });
        assert(result.items.length);
        assert(
          result.items.every((r) => r.collegeId === collegeId && r.authorityId === authorityId),
        );
      }
  pass('multiple university affiliations are scoped by exact college and authority');
  pass('published releases visible', (await repository.releases()).length === 1);
  const config = readApiEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });
  server = createApp(config, { check: async () => true, close: async () => {} }, repository).listen(
    0,
    '127.0.0.1',
  );
  await once(server, 'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port + '/api/v1/catalog/';
  const get = async (path, status = 200) => {
    const r = await fetch(endpoint + path);
    assert.equal(r.status, status, path);
    return r.json();
  };
  for (const [resource, count] of Object.entries({
    states: 2,
    districts: 3,
    authorities: 8,
    institutions: 27,
    courses: 20,
    specializations: 96,
    departments: 27,
  })) {
    const x = await get(resource + '?limit=100');
    pass('HTTP ' + resource + ' count', x.items.length === count);
  }
  const p = bundle.data.college_programs.find((r) => r.university_id);
  const filtered = await get(
    'programs?collegeId=' + p.college_id + '&authorityId=' + p.university_id,
  );
  pass(
    'HTTP exact parent filters',
    filtered.items.every(
      (r) => r.collegeId === p.college_id && r.authorityId === p.university_id,
    ) && filtered.items.length > 0,
  );
  await get('programs?limit=101', 400);
  await get('programs?collegeId=bad', 400);
  await get('programs?cursor=bad', 400);
  pass('HTTP rejects malformed filters and cursors');
  pass(
    'literal search safe',
    (await get('programs?q=' + encodeURIComponent("' OR 1=1 --"))).items.length === 0,
  );
  const eligibility = await get(
    'onboarding-eligibility?collegeId=' +
      p.college_id +
      '&authorityId=' +
      p.university_id +
      '&programId=' +
      p.id,
  );
  pass(
    'eligibility never activates institution',
    eligibility.requiresInstitutionConfirmation === true,
  );
  await get('releases');
  // Independent release snapshots must be additive and preserve prior identities and institution-managed records.
  function next(version, alter) {
    const x = structuredClone(bundle);
    x.manifest.release = version;
    alter(x);
    x.counts = x.manifest.counts = Object.fromEntries(order.map((t) => [t, x.data[t].length]));
    x.total = order.reduce((n, t) => n + x.data[t].length, 0);
    x.seedSha = rowHash({
      manifest: x.manifest,
      data: x.data,
      quarantine: x.quarantine,
      archive: x.archiveSha,
    });
    return x;
  }
  // Synthetic tenant configuration exists only in this disposable DB; imports must not touch it.
  const tenant = bundle.data.colleges[0].id,
    managedId = randomUUID();
  await db.query("INSERT INTO tenants(id,state) VALUES($1,'PENDING')", [tenant]);
  await db.query(
    "INSERT INTO academic_departments(id,tenant_id,code,name,state) VALUES($1,$2,'SYN','Synthetic institution-managed department','DRAFT')",
    [managedId, tenant],
  );
  const managedBefore = await scalar('SELECT to_jsonb(d) FROM academic_departments d WHERE id=$1', [
    managedId,
  ]);
  const synthetic = randomUUID(),
    yearlyId = randomUUID();
  const incremental = next('1.5.1', (x) => {
    x.data.states.push({
      id: synthetic,
      name: 'Synthetic test region',
      country: 'Synthetic',
      state_code: 'SYNTHETIC',
    });
    x.data.college_programs.push({
      ...p,
      id: yearlyId,
      source_program_name: 'Synthetic yearly programme test only',
      term_system: 'YEARLY',
      published_intake: null,
      intake_basis: null,
    });
  });
  await stageCatalog(urls.stager, incremental, a);
  await publishCatalog(urls.publisher, incremental, b);
  pass(
    'incremental additive snapshot preserves baseline',
    Number(await scalar('SELECT count(*) FROM states')) === 3,
  );
  pass(
    'institution-managed department survives re-import unchanged',
    canonical(
      await scalar('SELECT to_jsonb(d) FROM academic_departments d WHERE id=$1', [managedId]),
    ) === canonical(managedBefore),
  );
  const yearly = await repository.list('programs', {
    limit: 100,
    q: 'Synthetic yearly programme test only',
  });
  pass(
    'synthetic yearly programme retains yearly system',
    yearly.items.length === 1 && yearly.items[0].termSystem === 'YEARLY',
  );
  const failed = next('1.5.2', (x) => {
    x.data.states.push({
      id: randomUUID(),
      name: 'Rollback sentinel',
      country: 'Synthetic',
      state_code: 'ROLLBACK',
    });
    x.data.colleges[0].official_name = 'Synthetic collision';
  });
  await stageCatalog(urls.stager, failed, a);
  await assert.rejects(publishCatalog(urls.publisher, failed, b));
  pass(
    'collision rolls back later data and release approval',
    Number(await scalar("SELECT count(*) FROM states WHERE state_code='ROLLBACK'")) === 0 &&
      (await scalar("SELECT state FROM catalog_releases WHERE version='1.5.2'")) === 'STAGED',
  );
  const badStage = next('1.5.3', (x) => x.quarantine.push(x.quarantine[0]));
  await assert.rejects(stageCatalog(urls.stager, badStage, a));
  pass(
    'stage failure rolls back entire release',
    Number(await scalar("SELECT count(*) FROM catalog_releases WHERE version='1.5.3'")) === 0,
  );
  await db.query('ANALYZE college_programs');
  const performance = await rows(
    'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT id FROM college_programs WHERE college_id=$1 AND university_id=$2 ORDER BY id',
    [p.college_id, p.university_id],
  );
  console.log('CATALOG_QUERY_PLAN', JSON.stringify(performance[0]['QUERY PLAN']));
  const publishedPlan = await rows(
    'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT id FROM cc_public_college_programs WHERE college_id=$1 AND university_id=$2 ORDER BY id LIMIT 50',
    [p.college_id, p.university_id],
  );
  console.log('CATALOG_PUBLIC_QUERY_PLAN', JSON.stringify(publishedPlan[0]['QUERY PLAN']));
  pass('query plan measured on native PostgreSQL');
  console.log(
    'F06_NATIVE_RESULT',
    JSON.stringify({
      checks: checks.length,
      passed: checks,
      baseline: { strict: 506, quarantine: 954, references: bundle.references },
    }),
  );
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  await repository.close();
  await db.end();
}
