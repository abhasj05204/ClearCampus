import pg from 'pg';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
const url = new URL(process.env.F05_TEST_DATABASE_URL);
assert(/^\/cc_f0[56]_test_[a-f0-9]+$/.test(url.pathname));
const container = process.env.F05_POSTGRES_CONTAINER;
assert(/^[a-f0-9]{12,64}$/.test(container), 'Expected disposable CI service ID');
const name = url.pathname.slice(1),
  target = 'cc_f05_restore_' + randomBytes(8).toString('hex');
const admin = new pg.Client({ connectionString: url.href });
await admin.connect();
let created = false;
function docker(args, input) {
  const result = spawnSync('docker', ['exec', '-i', container, ...args], {
    input,
    maxBuffer: 32 * 1024 * 1024,
    encoding: null,
  });
  assert.equal(result.status, 0, result.stderr?.toString());
  return result.stdout;
}
async function fingerprint(client) {
  const { rows } = await client.query(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
  );
  const result = {};
  for (const { tablename } of rows) {
    assert(/^[a-z_][a-z0-9_]*$/.test(tablename));
    const q = await client.query(
      `SELECT count(*)::int AS count, md5(coalesce(string_agg(to_jsonb(t)::text, '' ORDER BY to_jsonb(t)::text),'')) AS hash FROM public."${tablename}" t`,
    );
    result[tablename] = q.rows[0];
  }
  return result;
}
try {
  const before = await fingerprint(admin);
  const backup = docker(['pg_dump', '-U', decodeURIComponent(url.username), '-Fc', '-d', name]);
  assert(backup.length > 0);
  await admin.query('CREATE DATABASE ' + target);
  created = true;
  docker(
    ['pg_restore', '-U', decodeURIComponent(url.username), '--exit-on-error', '-d', target],
    backup,
  );
  url.pathname = '/' + target;
  const restored = new pg.Client({ connectionString: url.href });
  await restored.connect();
  try {
    assert.deepEqual(await fingerprint(restored), before);
    const { rows } = await restored.query(
      "SELECT count(*)::int AS n FROM pg_class WHERE relnamespace='public'::regnamespace AND relforcerowsecurity",
    );
    assert.equal(rows[0].n, 55);
    console.log('PASS: pg_dump/pg_restore, exact table fingerprints and 55 forced RLS tables');
  } finally {
    await restored.end();
  }
} finally {
  if (created) await admin.query('DROP DATABASE ' + target + ' WITH (FORCE)');
  await admin.end();
}
