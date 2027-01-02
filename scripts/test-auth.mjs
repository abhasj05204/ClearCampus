import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const base = process.env.DATABASE_URL;
assert(base, 'Disposable PostgreSQL required');
const url = new URL(base);
assert(['127.0.0.1', 'localhost'].includes(url.hostname), 'Local/CI only');
const suffix = randomBytes(6).toString('hex'),
  name = 'cc_f07_test_' + suffix,
  login = 'cc_f07_id_' + suffix,
  pw = randomBytes(24).toString('hex');
const admin = new pg.Client({ connectionString: base });
await admin.connect();
let created = false,
  role = false;
const stagerLogin = 'cc_f07_stage_' + suffix,
  stagerPw = randomBytes(24).toString('hex');
let stagerRole = false;
const tenantLogin = 'cc_f07_tenant_' + suffix,
  tenantPw = randomBytes(24).toString('hex');
let tenantRole = false;
const run = (cmd, args, env) => {
  const r = spawnSync(cmd, args, { env: { ...process.env, ...env }, stdio: 'inherit' });
  assert.equal(r.status, 0, cmd + ' failed');
};
try {
  await admin.query('CREATE DATABASE ' + name);
  created = true;
  url.pathname = '/' + name;
  const env = { DATABASE_URL: url.href, NODE_ENV: 'test' };
  run('npm', ['run', 'migrate:deploy', '--workspace', '@clearcampus/database'], env);
  await admin.query(
    'CREATE ROLE ' +
      login +
      " LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '" +
      pw +
      "'",
  );
  role = true;
  await admin.query('GRANT cc_identity_runtime TO ' + login);
  await admin.query(
    'CREATE ROLE ' +
      stagerLogin +
      " LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '" +
      stagerPw +
      "'",
  );
  stagerRole = true;
  await admin.query('GRANT cc_catalog_maintainer TO ' + stagerLogin);
  await admin.query(
    'CREATE ROLE ' +
      tenantLogin +
      " LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '" +
      tenantPw +
      "'",
  );
  tenantRole = true;
  await admin.query('GRANT cc_tenant_runtime TO ' + tenantLogin);
  const tenantUrl = new URL(url);
  tenantUrl.username = tenantLogin;
  tenantUrl.password = tenantPw;
  const stager = new URL(url);
  stager.username = stagerLogin;
  stager.password = stagerPw;
  const identity = new URL(url);
  identity.username = login;
  identity.password = pw;
  const password = randomBytes(24).toString('base64url');
  const reviewerPassword = randomBytes(24).toString('base64url');
  run('node', ['scripts/auth-bootstrap.mjs'], {
    ...env,
    BOOTSTRAP_CONFIRM: 'two-operators-verified',
    BOOTSTRAP_ADMIN_EMAIL: 'first@example.invalid',
    BOOTSTRAP_REVIEWER_EMAIL: 'second@example.invalid',
    BOOTSTRAP_ADMIN_PASSWORD: password,
    BOOTSTRAP_REVIEWER_PASSWORD: reviewerPassword,
  });
  run('node', ['tests/auth/postgres.mjs'], {
    ...env,
    IDENTITY_DATABASE_URL: identity.href,
    F07_STAGER_URL: stager.href,
    F07_TENANT_URL: tenantUrl.href,
    F07_TEST_PASSWORD: password,
    F07_REVIEWER_PASSWORD: reviewerPassword,
  });
  if (process.env.F05_POSTGRES_CONTAINER)
    run('node', ['scripts/test-database-backup.mjs'], { F05_TEST_DATABASE_URL: url.href });
  else console.log('F07 native backup deferred: disposable CI PostgreSQL container not provided');
} finally {
  if (created) await admin.query('DROP DATABASE ' + name + ' WITH (FORCE)');
  if (role) await admin.query('DROP ROLE ' + login);
  if (stagerRole) await admin.query('DROP ROLE ' + stagerLogin);
  if (tenantRole) await admin.query('DROP ROLE ' + tenantLogin);
  await admin.end();
}
