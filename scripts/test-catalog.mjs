import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const base = process.env.DATABASE_URL;
assert(base, 'Disposable local/CI PostgreSQL required');
const url = new URL(base);
assert(['127.0.0.1', 'localhost'].includes(url.hostname), 'Local/CI only');
const suffix = randomBytes(6).toString('hex');
const name = 'cc_f06_test_' + suffix;
const admin = new pg.Client({ connectionString: base });
const roles = {
  stager: 'cc_catalog_maintainer',
  publisher: 'cc_catalog_publisher',
  reader: 'cc_catalog_reader',
};
const logins = [];
await admin.connect();
let created = false;
const run = (cmd, args, env) => {
  const r = spawnSync(cmd, args, { env: { ...process.env, ...env }, stdio: 'inherit' });
  assert.equal(r.status, 0, cmd + ' failed');
};
try {
  await admin.query('CREATE DATABASE ' + name);
  created = true;
  url.pathname = '/' + name;
  const env = { DATABASE_URL: url.href, F06_TEST_DATABASE_URL: url.href };
  run('npm', ['run', 'migrate:deploy', '--workspace', '@clearcampus/database'], env);
  run('npm', ['run', 'migrate:deploy', '--workspace', '@clearcampus/database'], env);
  for (const [kind, role] of Object.entries(roles)) {
    const login = 'cc_f06_' + kind + '_' + suffix,
      pw = randomBytes(24).toString('hex');
    await admin.query(
      'CREATE ROLE ' +
        login +
        " LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '" +
        pw +
        "'",
    );
    logins.push(login);
    await admin.query('GRANT ' + role + ' TO ' + login);
    const connection = new URL(url);
    connection.username = login;
    connection.password = pw;
    env['F06_' + kind.toUpperCase() + '_URL'] = connection.href;
  }
  run('node', ['tests/catalog/postgres.mjs'], env);
  if (process.env.F05_POSTGRES_CONTAINER)
    run('node', ['scripts/test-database-backup.mjs'], { ...env, F05_TEST_DATABASE_URL: url.href });
  else
    console.log(
      'Backup/restore requires CI PostgreSQL container; no matching local pg_dump binary.',
    );
} finally {
  if (created) await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)');
  for (const login of logins) await admin.query('DROP ROLE ' + login);
  await admin.end();
}
