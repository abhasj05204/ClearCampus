import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const { Client } = pg;
const base = process.env.DATABASE_URL;
assert(base, 'DATABASE_URL must point to a disposable local/CI PostgreSQL administrator');
const url = new URL(base);
assert(['127.0.0.1', 'localhost'].includes(url.hostname), 'Local/CI server only');
const name = 'cc_f05_test_' + randomBytes(8).toString('hex');
const admin = new Client({ connectionString: base });
await admin.connect();
let created = false;
const run = (cmd, args, env) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(cmd + ' failed: ' + r.status);
};
try {
  await admin.query('CREATE DATABASE ' + name);
  created = true;
  url.pathname = '/' + name;
  const env = { DATABASE_URL: url.href, F05_TEST_DATABASE_URL: url.href };
  for (let i = 0; i < 2; i++)
    run('npm', ['run', 'migrate:deploy', '--workspace', '@clearcampus/database'], env);
  run('npm', ['run', 'migrate:status', '--workspace', '@clearcampus/database'], env);
  run(
    'npm',
    [
      'exec',
      '--workspace',
      '@clearcampus/database',
      '--',
      'prisma',
      'migrate',
      'diff',
      '--from-config-datasource',
      '--to-schema',
      'prisma/schema.prisma',
      '--exit-code',
    ],
    env,
  );
  run('node', ['tests/database/scenarios.mjs'], env);
  // GitHub's PostgreSQL service has the matching pg_dump/pg_restore binaries.
  if (process.env.F05_POSTGRES_CONTAINER) {
    run('node', ['scripts/test-database-backup.mjs'], env);
  } else {
    console.log(
      'SKIP pg_dump/pg_restore: no matching PostgreSQL Docker service locally; required in CI',
    );
  }
  console.log('PASS: fresh migration, replay and native PostgreSQL scenario suite');
} finally {
  if (created) await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)');
  await admin.end();
}
