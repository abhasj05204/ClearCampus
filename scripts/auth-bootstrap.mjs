import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { passwordHash } from '../apps/api/dist/security/crypto.js';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const {
  DATABASE_URL,
  BOOTSTRAP_ADMIN_EMAIL,
  BOOTSTRAP_REVIEWER_EMAIL,
  BOOTSTRAP_ADMIN_PASSWORD,
  BOOTSTRAP_REVIEWER_PASSWORD,
  BOOTSTRAP_CONFIRM,
} = process.env;
assert(
  BOOTSTRAP_CONFIRM === 'two-operators-verified',
  'Explicit verified two-operator consent required',
);
const emails = [BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_REVIEWER_EMAIL].map((x) => x?.toLowerCase());
const passwords = [BOOTSTRAP_ADMIN_PASSWORD, BOOTSTRAP_REVIEWER_PASSWORD];
assert(
  emails.every((x) => x && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) && emails[0] !== emails[1],
  'Distinct verified operator emails required',
);
assert(
  passwords.every((x) => x && x.length >= 16) && passwords[0] !== passwords[1],
  'Distinct strong operator passwords required',
);
assert(DATABASE_URL, 'Owner connection required');
const ceiling = JSON.parse(
  await readFile(
    new URL('../docs/architecture/api/permission_ceiling.json', import.meta.url),
    'utf8',
  ),
);
const db = new pg.Client({ connectionString: DATABASE_URL });
await db.connect();
try {
  await db.query('BEGIN');
  await db.query("SELECT pg_advisory_xact_lock(hashtext('cc-f07-bootstrap'))");
  const exists = await db.query("SELECT id FROM role_grants WHERE role_code='SUPER_ADMIN'");
  if (exists.rowCount) throw new Error('Bootstrap refused: administrator history exists');
  for (const r of ceiling.roles)
    await db.query('INSERT INTO roles(code,label) VALUES($1,$2) ON CONFLICT DO NOTHING', [
      r.code,
      r.label,
    ]);
  for (const r of ceiling.permissions)
    await db.query(
      'INSERT INTO permissions(code,description) VALUES($1,$2) ON CONFLICT DO NOTHING',
      [r.code, r.description],
    );
  for (const r of ceiling.rolePermissions)
    await db.query(
      'INSERT INTO role_permissions(role_code,permission_code) VALUES($1,$2) ON CONFLICT DO NOTHING',
      [r.role_code, r.permission_code],
    );
  const ids = [randomUUID(), randomUUID()];
  for (let i = 0; i < 2; i++) {
    await db.query('INSERT INTO users(id,display_name,email) VALUES($1,$2,$3)', [
      ids[i],
      'Authorized platform operator',
      emails[i],
    ]);
    await db.query(
      'INSERT INTO auth_private.credentials(user_id,email,password_hash,verified_at) VALUES($1,$2,$3,now())',
      [ids[i], emails[i], await passwordHash(passwords[i])],
    );
    await db.query(
      "INSERT INTO identities(user_id,issuer,subject,email_verified_at) VALUES($1::uuid,'clearcampus-local',$1::uuid::text,now())",
      [ids[i]],
    );
  }
  for (const id of ids) {
    const grant = randomUUID();
    await db.query(
      "INSERT INTO role_grants(id,user_id,role_code,starts_at,granted_by,approved_by) VALUES($1,$2,'SUPER_ADMIN',now(),$3,$4)",
      [grant, id, ids[0], ids[1]],
    );
    await db.query(
      "INSERT INTO grant_permissions(grant_id,role_code,permission_code) SELECT $1,role_code,permission_code FROM role_permissions WHERE role_code='SUPER_ADMIN'",
      [grant],
    );
    await db.query(
      "INSERT INTO auth_private.security_events(actor_id,action,outcome,request_id) VALUES($1,'BOOTSTRAP','SUCCESS',$2)",
      [id, randomUUID()],
    );
  }
  await db.query('COMMIT');
  console.log('Two platform operators initialized; MFA enrollment required.');
} catch (e) {
  await db.query('ROLLBACK');
  console.error('Bootstrap refused or failed; no changes committed.');
  process.exitCode = 1;
  if (process.env.NODE_ENV === 'test') throw e;
} finally {
  await db.end();
}
