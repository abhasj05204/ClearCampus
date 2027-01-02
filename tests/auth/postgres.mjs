import assert from 'node:assert/strict';
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { validateBrowser } from './browser.mjs';
import { loadBundle } from '../../scripts/catalog/bundle.mjs';
import { stageCatalog } from '../../scripts/catalog/import.mjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { createIdentityDatabase, createTenantDatabase } from '@clearcampus/database';
import { readApiEnv } from '@clearcampus/validation';
import { AuthService } from '../../apps/api/dist/security/service.js';
import { ScopedAcademicAccess } from '../../apps/api/dist/security/resource.js';
import { validatePerformance } from './performance.mjs';
import { validateScopes } from './scopes.mjs';
import { createApp } from '../../apps/api/dist/app.js';
import {
  totp,
  digest,
  passwordMatches,
  passwordHash,
} from '../../apps/api/dist/security/crypto.js';
const db = createIdentityDatabase(process.env.IDENTITY_DATABASE_URL),
  owner = new pg.Client({ connectionString: process.env.DATABASE_URL });
await owner.connect();
const inbox = [],
  deliveries = [],
  transportState = { failNext: false },
  service = new AuthService(
    db,
    {
      async send(m, key) {
        deliveries.push(key);
        if (transportState.failNext) {
          transportState.failNext = false;
          throw new Error('synthetic failure');
        }
        inbox.push(m);
      },
    },
    randomBytes(32),
  );
const tenantDb = createTenantDatabase(process.env.F07_TENANT_URL);
const makeApp = () =>
  createApp(
    readApiEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      ALLOWED_ORIGINS: 'http://localhost:3000,http://127.0.0.1:3001',
    }),
    { check: async () => true, close: async () => {} },
    undefined,
    service,
    new ScopedAcademicAccess(service, tenantDb),
  );
const server = makeApp().listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = 'http://127.0.0.1:' + server.address().port + '/api/v1/auth';
const requestTimings = { login: [], session: [], authorization: [], other: [] };
let cookie = '',
  csrf = '',
  checks = 0;
async function request(path, body, status, options = {}) {
  const headers = {
    origin: 'http://localhost:3000',
    'content-type': 'application/json',
    ...(cookie ? { cookie } : {}),
    ...(csrf ? { 'x-csrf-token': csrf } : {}),
    ...options.headers,
  };
  const started = performance.now();
  const r = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json();
  requestTimings[
    path === '/login'
      ? 'login'
      : path === '/me'
        ? 'session'
        : path.startsWith('/context') || path.startsWith('/grants')
          ? 'authorization'
          : 'other'
  ].push(performance.now() - started);
  assert.equal(r.status, status, path + ' ' + JSON.stringify(j));
  checks++;
  await service.outbox.drain();
  if (options.capture) {
    const c = r.headers.get('set-cookie');
    assert(c?.includes('HttpOnly') && c.includes('SameSite=Lax'));
    cookie = c.split(';')[0];
    csrf = j.csrf;
    assert(!('raw' in j));
  }
  return j;
}
const email = 'first@example.invalid',
  password = process.env.F07_TEST_PASSWORD;
const decode32 = (s) => {
  let v = 0,
    b = 0;
  const out = [];
  for (const c of s) {
    v = (v << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);
    b += 5;
    if (b >= 8) {
      out.push((v >>> (b - 8)) & 255);
      b -= 8;
    }
  }
  return Buffer.from(out);
};
try {
  assert.equal(totp(Buffer.from('12345678901234567890'), 1), '287082');
  checks++;
  const counts = await owner.query(
    'SELECT (SELECT count(*) FROM roles)::int roles,(SELECT count(*) FROM permissions)::int permissions,(SELECT count(*) FROM role_permissions)::int mappings',
  );
  assert.deepEqual(counts.rows[0], { roles: 7, permissions: 134, mappings: 413 });
  checks++;
  await request('/me', undefined, 401);
  await request('/login', { email, password, role: 'SUPER_ADMIN' }, 400);
  await request('/login', { email, password: 'bad' }, 401);
  await request('/login', { email, password }, 403, {
    headers: { origin: 'https://malicious.invalid' },
  });
  await request('/login', { email, password }, 200, { capture: true });
  const firstCookie = cookie;
  const me = await request('/me', undefined, 200);
  assert.equal(me.grants[0].role_code, 'SUPER_ADMIN');
  assert.deepEqual(me.grants[0].permissions, []);
  await request('/context', { grantId: me.grants[0].id }, 403);
  await request('/logout', {}, 403, { headers: { 'x-csrf-token': 'invalid' } });
  const enroll = await request('/mfa/enroll', { password }, 200);
  const secret = decode32(enroll.secret),
    step = Math.floor(Date.now() / 30000);
  const confirmed = await request(
    '/mfa/confirm',
    { challenge: enroll.challenge, code: totp(secret, step) },
    200,
    { capture: true },
  );
  assert.equal(confirmed.recoveryCodes.length, 8);
  assert.notEqual(cookie, firstCookie);
  await request('/me', undefined, 401, { headers: { cookie: firstCookie } });
  const current = await request('/me', undefined, 200);
  assert(current.grants[0].permissions.includes('identity.grant'));
  await request('/context', { grantId: current.grants[0].id }, 200);
  await request('/context', { grantId: randomUUID() }, 403);
  await request('/sessions', undefined, 200);
  const initialSession = { cookie, csrf };
  // Populate the approved catalog only in this disposable database; the F06 suite separately tests publication.
  const manifest = JSON.parse(await readFile('datasets/v1.5/seed/manifest.json', 'utf8'));
  for (const table of manifest.import_order) {
    const records = JSON.parse(await readFile('datasets/v1.5/seed/' + table + '.json', 'utf8'));
    for (const row of records)
      await owner.query(
        'INSERT INTO ' + table + ' SELECT (jsonb_populate_record(NULL::' + table + ',$1::jsonb)).*',
        [JSON.stringify(row)],
      );
  }
  const { rows: colleges } = await owner.query(
    'SELECT c.id FROM colleges c WHERE EXISTS (SELECT 1 FROM college_programs p WHERE p.college_id=c.id) ORDER BY c.id LIMIT 2',
  );
  assert.equal(colleges.length, 2);
  const [tenant, otherTenant] = colleges.map((c) => c.id);
  for (const id of [tenant, otherTenant])
    await owner.query(
      "INSERT INTO tenants(id,state,activated_by,activated_at) VALUES($1,'ACTIVE',$2,now())",
      [id, current.id],
    );
  const target = randomUUID(),
    targetEmail = 'college-admin@example.invalid',
    targetPassword = randomBytes(24).toString('base64url');
  await owner.query('INSERT INTO users(id,display_name,email) VALUES($1,$2,$3)', [
    target,
    'Synthetic College Admin',
    targetEmail,
  ]);
  await owner.query(
    'INSERT INTO auth_private.credentials(user_id,email,password_hash,verified_at) VALUES($1,$2,$3,now())',
    [target, targetEmail, await passwordHash(targetPassword)],
  );
  const proposal = {
    userId: target,
    role: 'COLLEGE_ADMIN',
    tenantId: tenant,
    authorityId: null,
    departmentId: null,
    sectionId: null,
    institutionCode: 'TEST-ADMIN',
    permissions: ['identity.grant', 'identity.grantApprove'],
    reason: 'Synthetic independent grant validation',
  };
  const options = { headers: { 'x-acting-grant': current.grants[0].id } };
  const bundle = loadBundle();
  await assert.rejects(
    stageCatalog(process.env.F07_STAGER_URL, bundle, {
      sessionToken: randomBytes(32).toString('base64url'),
      grantId: current.grants[0].id,
    }),
  );
  checks++;
  await stageCatalog(process.env.F07_STAGER_URL, bundle, {
    sessionToken: cookie.split('=')[1],
    grantId: current.grants[0].id,
  });
  checks++;
  const proposed = await request('/grants/propose', proposal, 201, options);
  await request(
    '/grants/review',
    { id: proposed.id, approve: true, reason: 'Self-review must be denied' },
    403,
    options,
  );
  await request('/grants/propose', { ...proposal, role: 'SUPER_ADMIN' }, 403, options);
  await request(
    '/login',
    { email: 'second@example.invalid', password: process.env.F07_REVIEWER_PASSWORD },
    200,
    { capture: true },
  );
  const enroll2 = await request(
    '/mfa/enroll',
    { password: process.env.F07_REVIEWER_PASSWORD },
    200,
  );
  await request(
    '/mfa/confirm',
    {
      challenge: enroll2.challenge,
      code: totp(decode32(enroll2.secret), Math.floor(Date.now() / 30000)),
    },
    200,
    { capture: true },
  );
  const reviewer = await request('/me', undefined, 200);
  const reviewerOptions = { headers: { 'x-acting-grant': reviewer.grants[0].id } };
  const published = await request(
    '/catalog/publish',
    { version: bundle.manifest.release, sha256: bundle.seedSha },
    200,
    reviewerOptions,
  );
  assert.equal(published.result[0].records, 506);
  checks++;
  const publishedCount = await owner.query('SELECT count(*)::int n FROM cc_public_colleges');
  assert.equal(publishedCount.rows[0].n, 27);
  checks++;
  const [candidate] = (
    await owner.query(
      'SELECT a.college_id,a.university_id FROM cc_public_college_affiliations a JOIN cc_public_college_programs p ON p.college_id=a.college_id AND p.university_id=a.university_id WHERE (a.valid_from IS NULL OR a.valid_from<=current_date) AND (a.valid_to IS NULL OR a.valid_to>=current_date) AND NOT EXISTS(SELECT 1 FROM tenants t WHERE t.id=a.college_id) LIMIT 1',
    )
  ).rows;
  assert(candidate, 'Published eligible college expected');
  const reviewerSession = { cookie, csrf };
  cookie = initialSession.cookie;
  csrf = initialSession.csrf;
  const activation = await request(
    '/onboarding/propose',
    {
      collegeId: candidate.college_id,
      authorityId: candidate.university_id,
      evidence: 'Synthetic test registrar evidence only',
      reason: 'Test two person institutional activation',
    },
    201,
    options,
  );
  await request(
    '/onboarding/review',
    { id: activation.id, approve: true, reason: 'Same actor denial' },
    403,
    options,
  );
  cookie = reviewerSession.cookie;
  csrf = reviewerSession.csrf;
  await request(
    '/onboarding/review',
    { id: activation.id, approve: true, reason: 'Independent eligibility confirmation' },
    200,
    reviewerOptions,
  );
  assert.equal(
    (await owner.query('SELECT state FROM tenants WHERE id=$1', [candidate.college_id])).rows[0]
      .state,
    'ACTIVE',
  );
  checks++;
  for (const action of ['SUSPEND', 'RESTORE']) {
    cookie = initialSession.cookie;
    csrf = initialSession.csrf;
    const stateRequest = await request(
      '/onboarding/propose',
      {
        action,
        collegeId: candidate.college_id,
        authorityId: candidate.university_id,
        evidence: 'Synthetic institutional state evidence',
        reason: 'Independent synthetic state transition',
      },
      201,
      options,
    );
    await request(
      '/onboarding/review',
      { id: stateRequest.id, approve: true, reason: 'Cannot independently self review' },
      403,
      options,
    );
    cookie = reviewerSession.cookie;
    csrf = reviewerSession.csrf;
    await request(
      '/onboarding/review',
      { id: stateRequest.id, approve: true, reason: 'Independent institution state approval' },
      200,
      reviewerOptions,
    );
    const state = await owner.query('SELECT state FROM tenants WHERE id=$1', [
      candidate.college_id,
    ]);
    assert.equal(state.rows[0].state, action === 'SUSPEND' ? 'SUSPENDED' : 'ACTIVE');
    checks++;
  }
  await request('/audit', undefined, 200, reviewerOptions);
  const {
    rows: [reviewItem],
  } = await owner.query("SELECT id,version FROM catalog_review_items WHERE state='OPEN' LIMIT 1");
  const reviewBody = {
    id: reviewItem.id,
    version: reviewItem.version,
    state: 'IN_REVIEW',
    evidence: 'https://synthetic.invalid/review',
    reason: 'Synthetic catalog review validation',
  };
  const reviewResult = await request('/catalog/review', reviewBody, 200, reviewerOptions);
  assert.equal(reviewResult.result[0].version, reviewItem.version + 1);
  await request('/catalog/review', reviewBody, 409, reviewerOptions);
  checks++;

  await request(
    '/grants/review',
    { id: proposed.id, approve: true, reason: 'Independent synthetic approval' },
    200,
    reviewerOptions,
  );
  await request(
    '/grants/review',
    { id: proposed.id, approve: true, reason: 'Replay must be denied' },
    409,
    reviewerOptions,
  );
  await request('/login', { email: targetEmail, password: targetPassword }, 200, { capture: true });
  const targetEnroll = await request('/mfa/enroll', { password: targetPassword }, 200);
  await request(
    '/mfa/confirm',
    {
      challenge: targetEnroll.challenge,
      code: totp(decode32(targetEnroll.secret), Math.floor(Date.now() / 30000)),
    },
    200,
    { capture: true },
  );
  const targetMe = await request('/me', undefined, 200);
  assert.equal(targetMe.grants[0].tenant_id, tenant);
  checks++;
  const targetSession = { cookie, csrf };
  const targetOptions = { headers: { 'x-acting-grant': targetMe.grants[0].id } };
  await request(
    '/invitations',
    { email: 'synthetic-student@example.invalid', tenantId: otherTenant },
    403,
    targetOptions,
  );
  await request(
    '/invitations',
    { email: 'synthetic-student@example.invalid', tenantId: tenant },
    202,
    targetOptions,
  );
  const invite = inbox.pop();
  assert.equal(invite.purpose, 'INVITE');
  const invitePassword = randomBytes(24).toString('base64url');
  await request(
    '/invitations/claim',
    { token: invite.token, name: 'Synthetic Student', password: invitePassword },
    201,
  );
  await request(
    '/invitations/claim',
    { token: invite.token, name: 'Synthetic Student', password: invitePassword },
    401,
  );
  await request('/login', { email: invite.to, password: invitePassword }, 200, { capture: true });
  const studentMe = await request('/me', undefined, 200);
  assert.deepEqual(studentMe.grants, []);
  checks++;
  await request('/context', { grantId: targetMe.grants[0].id }, 403);
  await request('/catalog/publish', { version: '1.5', sha256: '0'.repeat(64) }, 403, targetOptions);
  if (process.env.F07_BROWSER === '1') {
    const worker = setInterval(() => {
      void service.outbox.drain().catch(() => {});
    }, 100);
    worker.unref();
    try {
      await validateBrowser(
        'http://127.0.0.1:' + server.address().port,
        invite.to,
        invitePassword,
        inbox,
      );
    } finally {
      clearInterval(worker);
    }
    inbox.length = 0;
  }
  // Separate lifecycle/security batch; do not relax production rate-limit thresholds.
  await owner.query('DELETE FROM auth_private.rate_buckets WHERE bucket=$1', [
    digest('auth-ip:127.0.0.1'),
  ]);
  const studentSession = { cookie, csrf };
  cookie = targetSession.cookie;
  csrf = targetSession.csrf;
  await request('/mfa/disable', { password: targetPassword, code: '000000' }, 403);
  const existingInvite = await request(
    '/invitations',
    { email: invite.to, tenantId: tenant, role: 'STUDENT', ttlMinutes: 60 },
    202,
    targetOptions,
  );
  const oldToken = inbox.pop().token;
  const listed = await request('/invitations?limit=20', undefined, 200, targetOptions);
  assert(listed.items.some((x) => x.id === existingInvite.id && x.requested_role === 'STUDENT'));
  const renewed = await request(
    '/invitations/reissue',
    { id: existingInvite.id },
    200,
    targetOptions,
  );
  const newToken = inbox.pop().token;
  assert.notEqual(renewed.id, existingInvite.id);
  await request(
    '/invitations/claim',
    { token: oldToken, name: 'Synthetic Student', password: invitePassword },
    401,
  );
  await request(
    '/invitations/claim',
    { token: newToken, name: 'Synthetic Student', password: invitePassword },
    409,
  );
  await request('/invitations/accept', { token: newToken }, 401);
  cookie = studentSession.cookie;
  csrf = studentSession.csrf;
  const accept = async () =>
    fetch(base + '/invitations/accept', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        cookie,
        'x-csrf-token': csrf,
      },
      body: JSON.stringify({ token: newToken }),
    });
  const accepted = await Promise.all([accept(), accept()]);
  assert.deepEqual(accepted.map((r) => r.status).sort(), [200, 401]);
  checks += 2;
  cookie = targetSession.cookie;
  csrf = targetSession.csrf;
  transportState.failNext = true;
  const retryInvite = await request(
    '/invitations',
    { email: 'retry@example.invalid', tenantId: tenant, role: 'FACULTY' },
    202,
    targetOptions,
  );
  const failed = await owner.query(
    'SELECT id,envelope,attempts FROM auth_private.mail_outbox WHERE envelope IS NOT NULL AND attempts=1',
  );
  assert.equal(failed.rowCount, 1);
  assert(!failed.rows[0].envelope.includes('retry@example.invalid'));
  await owner.query('UPDATE auth_private.mail_outbox SET next_attempt_at=now() WHERE id=$1', [
    failed.rows[0].id,
  ]);
  await service.outbox.drain();
  assert.equal(deliveries.at(-1), deliveries.at(-2));
  assert.equal(inbox.at(-1).to, 'retry@example.invalid');
  const retryToken = inbox.pop().token;
  await request('/invitations/cancel', { id: retryInvite.id }, 200, targetOptions);
  await request(
    '/invitations/claim',
    { token: retryToken, name: 'Synthetic Retry', password: invitePassword },
    401,
  );
  await service.outbox.cleanup();
  checks += 4;
  cookie = studentSession.cookie;
  csrf = studentSession.csrf;
  const studentMfa = await request('/mfa/enroll', { password: invitePassword }, 200);
  const mfaSecret = decode32(studentMfa.secret),
    mfaStep = Math.floor(Date.now() / 30000);
  await request(
    '/mfa/confirm',
    { challenge: studentMfa.challenge, code: totp(mfaSecret, mfaStep) },
    200,
    { capture: true },
  );
  await request('/mfa/disable', { password: invitePassword, code: totp(mfaSecret, mfaStep) }, 401);
  await request(
    '/mfa/disable',
    { password: invitePassword, code: totp(mfaSecret, mfaStep + 1) },
    200,
  );
  await request('/me', undefined, 401);
  await request('/login', { email: invite.to, password: invitePassword }, 200, { capture: true });
  assert.equal((await request('/me', undefined, 200)).mfaVerified, false);
  const changedPassword = randomBytes(24).toString('base64url');
  await request('/change-password', { oldPassword: 'incorrect', password: changedPassword }, 401);
  await request(
    '/change-password',
    { oldPassword: invitePassword, password: changedPassword },
    200,
  );
  await request('/me', undefined, 401);
  await request('/login', { email: invite.to, password: invitePassword }, 401);
  await request('/login', { email: invite.to, password: changedPassword }, 200, { capture: true });
  const verifyUser = randomUUID(),
    verifyAddress = 'unverified@example.invalid';
  await owner.query('INSERT INTO users(id,display_name,email) VALUES($1,$2,$3)', [
    verifyUser,
    'Synthetic Unverified',
    verifyAddress,
  ]);
  await owner.query(
    'INSERT INTO auth_private.credentials(user_id,email,password_hash) VALUES($1,$2,$3)',
    [verifyUser, verifyAddress, await passwordHash(changedPassword)],
  );
  await request('/login', { email: verifyAddress, password: changedPassword }, 401);
  await request('/resend-verification', { email: verifyAddress }, 202);
  const expired = inbox.at(-1).token;
  await owner.query(
    "UPDATE auth_private.action_tokens SET expires_at=now()-interval '1 second' WHERE token_hash=$1",
    [digest(expired)],
  );
  await request('/verify-email', { token: expired }, 401);
  await request('/resend-verification', { email: verifyAddress }, 202);
  const verification = inbox.at(-1).token;
  await request('/verify-email', { token: verification }, 200);
  await request('/verify-email', { token: verification }, 401);
  await request('/login', { email: verifyAddress, password: changedPassword }, 200, {
    capture: true,
  });
  inbox.length = 0;
  cookie = initialSession.cookie;
  csrf = initialSession.csrf;

  await request('/logout', {}, 200);
  await request('/me', undefined, 401);
  const challenge = await request('/login', { email, password }, 200);
  await request(
    '/mfa/login',
    { challenge: challenge.challenge, code: confirmed.recoveryCodes[0] },
    200,
    { capture: true },
  );
  await request(
    '/mfa/login',
    { challenge: challenge.challenge, code: confirmed.recoveryCodes[0] },
    401,
  );
  const second = await request('/login', { email, password }, 200);
  await request(
    '/mfa/login',
    { challenge: second.challenge, code: confirmed.recoveryCodes[0] },
    401,
  );
  await request('/forgot-password', { email: 'unknown@example.invalid' }, 202);
  assert.equal(inbox.length, 0);
  await request('/forgot-password', { email }, 202);
  assert.equal(inbox.length, 1);
  const reset = inbox[0].token,
    newPassword = randomBytes(24).toString('base64url');
  await request('/reset-password', { token: reset, password: newPassword }, 200);
  await request('/reset-password', { token: reset, password }, 401);
  await request('/me', undefined, 401);
  const stored = await owner.query(
    'SELECT password_hash FROM auth_private.credentials WHERE email=$1',
    [email],
  );
  assert(await passwordMatches(newPassword, stored.rows[0].password_hash));
  checks++;
  await request('/login', { email, password }, 401);
  const next = await request('/login', { email, password: newPassword }, 200);
  await request(
    '/mfa/login',
    { challenge: next.challenge, code: confirmed.recoveryCodes[1] },
    200,
    { capture: true },
  );
  const sessionHash = digest(cookie.split('=')[1]);
  await owner.query(
    "UPDATE auth_private.session_state SET last_seen=now()-interval '31 minutes' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$1)",
    [sessionHash],
  );
  await request('/me', undefined, 401);
  await assert.rejects(
    db.transaction((tx) => tx.$executeRaw`DELETE FROM auth_private.security_events`),
  );
  checks++;
  assert(
    (await owner.query('SELECT count(*)::int n FROM auth_private.security_events')).rows[0].n > 0,
  );
  checks++;
  await owner.query('DELETE FROM auth_private.rate_buckets WHERE bucket=$1', [
    digest('auth-ip:127.0.0.1'),
  ]);
  // Independent HTTP scope test process with a fresh in-memory edge limiter;
  // the PostgreSQL limiter is separately exercised, not disabled in production.
  const scopeServer = makeApp().listen(0, '127.0.0.1');
  await new Promise((r) => scopeServer.once('listening', r));
  try {
    checks += await validateScopes({
      owner,
      db,
      base: 'http://127.0.0.1:' + scopeServer.address().port + '/api/v1/auth',
      tenant,
      otherTenant,
      admin: current.id,
      reviewer: reviewer.id,
    });
  } finally {
    scopeServer.close();
  }
  const rateKey = 'synthetic-rate-' + randomUUID();
  await service.limit(rateKey, 2, 60);
  await service.limit(rateKey, 2, 60);
  await assert.rejects(service.limit(rateKey, 2, 60), (e) => e.status === 429);
  checks++;
  await validatePerformance(owner, service, requestTimings, {
    id: verifyUser,
    email: verifyAddress,
    password: changedPassword,
  });
  console.log('F07_AUTH_POSTGRES_PASS', JSON.stringify({ checks }));
} finally {
  server.close();
  await tenantDb.close();
  await db.close();
  await owner.end();
}
