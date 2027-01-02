import type { IdentityTx } from '@clearcampus/database';
import type { Role, VerifiedActor } from '@clearcampus/types';
import { csrf, digest, token } from './crypto.js';
export type Session = {
  id: string;
  user_id: string;
  email: string;
  display_name: string;
  mfa_at: Date | null;
  expires_at: Date;
  reauthenticated_at: Date;
};
export type Grant = {
  id: string;
  role_code: Role;
  tenant_id: string | null;
  university_id: string | null;
  department_id: string | null;
  section_id: string | null;
  permissions: string[];
  expires_at: Date | null;
};
export async function activeSession(tx: IdentityTx, raw: string): Promise<Session | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
  // Serialize validation and security mutations against the actor's account row.
  // The second statement reads a fresh snapshot after acquiring the lock.
  const [account] = await tx.$queryRaw<
    Array<{ id: string }>
  >`SELECT u.id FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=${digest(raw)} FOR UPDATE OF u`;
  if (!account) return null;
  const [row] = await tx.$queryRaw<
    Session[]
  >`SELECT s.id,s.user_id,c.email,u.display_name,s.mfa_at,s.expires_at,st.reauthenticated_at
 FROM sessions s JOIN users u ON u.id=s.user_id JOIN auth_private.credentials c ON c.user_id=u.id
 JOIN auth_private.session_state st ON st.session_id=s.id
 WHERE s.token_hash=${digest(raw)} AND s.revoked_at IS NULL AND s.expires_at>now() AND st.last_seen>now()-interval '30 minutes'
 AND s.auth_epoch=u.auth_epoch AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL`;
  if (!row) return null;
  await tx.$executeRaw`UPDATE auth_private.session_state SET last_seen=now() WHERE session_id=${row.id}::uuid`;
  return row;
}
export async function grants(tx: IdentityTx, user: string): Promise<Grant[]> {
  return tx.$queryRaw<Grant[]>`
 SELECT g.id,g.role_code,g.tenant_id,g.university_id,g.department_id,g.section_id,g.ends_at AS expires_at,
 ARRAY(SELECT p.permission_code FROM grant_permissions p JOIN role_permissions r ON r.role_code=p.role_code AND r.permission_code=p.permission_code WHERE p.grant_id=g.id ORDER BY p.permission_code) AS permissions
 FROM role_grants g WHERE g.user_id=${user}::uuid AND g.revoked_at IS NULL AND g.starts_at<=now() AND (g.ends_at IS NULL OR g.ends_at>now())
 AND (g.tenant_id IS NULL OR (EXISTS(SELECT 1 FROM tenants t WHERE t.id=g.tenant_id AND t.state='ACTIVE') AND EXISTS(SELECT 1 FROM members m WHERE m.tenant_id=g.tenant_id AND m.user_id=g.user_id AND m.status='ACTIVE' AND m.joined_on<=current_date AND (m.left_on IS NULL OR m.left_on>=current_date))))
 ORDER BY g.id`;
}
export function actorFrom(s: Session, g: Grant): VerifiedActor {
  return {
    userId: s.user_id,
    grantId: g.id,
    role: g.role_code,
    scope: {
      tenantId: g.tenant_id ?? undefined,
      authorityId: g.university_id ?? undefined,
      departmentId: g.department_id ?? undefined,
      sectionId: g.section_id ?? undefined,
    },
    permissions: g.permissions,
    expiresAt: Math.min(s.expires_at.getTime(), g.expires_at?.getTime() ?? Infinity),
  };
}
export async function newSession(tx: IdentityTx, user: string, mfa: boolean) {
  const raw = token();
  const [s] = await tx.$queryRaw<
    Array<{ id: string }>
  >`INSERT INTO sessions(user_id,token_hash,auth_epoch,expires_at,mfa_at)
 SELECT id,${digest(raw)},auth_epoch,now()+interval '12 hours',CASE WHEN ${mfa} THEN now() ELSE NULL END FROM users WHERE id=${user}::uuid AND disabled_at IS NULL RETURNING id`;
  if (!s) throw new Error('Session unavailable');
  await tx.$executeRaw`INSERT INTO auth_private.session_state(session_id,csrf_hash) VALUES(${s.id}::uuid,${digest(csrf(raw))})`;
  return { raw, csrf: csrf(raw) };
}
export async function revokeAll(tx: IdentityTx, user: string) {
  await tx.$executeRaw`UPDATE users SET auth_epoch=auth_epoch+1 WHERE id=${user}::uuid`;
  await tx.$executeRaw`UPDATE sessions SET revoked_at=now() WHERE user_id=${user}::uuid AND revoked_at IS NULL`;
  await tx.$executeRaw`UPDATE auth_private.action_tokens SET consumed_at=now() WHERE user_id=${user}::uuid AND purpose IN ('MFA_LOGIN','MFA_ENROLL','RESET') AND consumed_at IS NULL`;
}
