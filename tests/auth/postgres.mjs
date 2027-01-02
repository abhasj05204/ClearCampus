import assert from 'node:assert/strict';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { createIdentityDatabase } from '@clearcampus/database';
import { readApiEnv } from '@clearcampus/validation';
import { AuthService } from '../../apps/api/dist/security/service.js';
import { createApp } from '../../apps/api/dist/app.js';
import { totp, digest, passwordMatches } from '../../apps/api/dist/security/crypto.js';
const db = createIdentityDatabase(process.env.IDENTITY_DATABASE_URL),
  owner = new pg.Client({ connectionString: process.env.DATABASE_URL });
await owner.connect();
const inbox = [],
  service = new AuthService(
    db,
    {
      async send(m) {
        inbox.push(m);
      },
    },
    randomBytes(32),
  );
const app = createApp(
  readApiEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }),
  { check: async () => true, close: async () => {} },
  undefined,
  service,
);
const server = app.listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = 'http://127.0.0.1:' + server.address().port + '/api/v1/auth';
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
  const r = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json();
  assert.equal(r.status, status, path + ' ' + JSON.stringify(j));
  checks++;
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
  console.log('F07_AUTH_POSTGRES_PASS', JSON.stringify({ checks }));
} finally {
  server.close();
  await db.close();
  await owner.end();
}
