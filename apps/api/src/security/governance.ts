import type { IdentityTx } from '@clearcampus/database';
import type { GrantProposal } from '@clearcampus/validation';
import type { VerifiedActor } from '@clearcampus/types';
import { HttpError } from '../errors.js';
import { event } from './actions.js';
import { actorFrom, grants, revokeAll } from './session.js';
import type { AuthService } from './service.js';
const forbid = () => new HttpError(403, 'FORBIDDEN', 'Delegation not permitted');
const conflict = () => new HttpError(409, 'STATE_CONFLICT', 'Governance state changed');
function scopeValid(p: GrantProposal) {
  if (p.role === 'SUPER_ADMIN') return false; // separate operator ceremony
  if (p.role === 'UNIVERSITY_ADMIN')
    return !!p.authorityId && !p.tenantId && !p.departmentId && !p.sectionId && !p.institutionCode;
  if (!p.tenantId || p.authorityId || !p.institutionCode) return false;
  return p.role === 'HOD'
    ? !!p.departmentId && !p.sectionId
    : p.role === 'COORDINATOR'
      ? !!p.sectionId && !p.departmentId
      : !p.departmentId && !p.sectionId;
}
async function canDelegate(tx: IdentityTx, actor: VerifiedActor, p: GrantProposal) {
  if (!scopeValid(p) || actor.userId === p.userId) return false;
  if (p.tenantId) {
    const [t] = await tx.$queryRaw<
      Array<{ ok: boolean }>
    >`SELECT EXISTS(SELECT 1 FROM tenants WHERE id=${p.tenantId}::uuid AND state='ACTIVE') AS ok`;
    if (!t?.ok) return false;
  }
  if (p.authorityId) {
    const [u] = await tx.$queryRaw<
      Array<{ ok: boolean }>
    >`SELECT EXISTS(SELECT 1 FROM cc_public_universities WHERE id=${p.authorityId}::uuid) AS ok`;
    if (!u?.ok) return false;
  }
  if (actor.role === 'SUPER_ADMIN') return true;
  if (
    actor.role === 'UNIVERSITY_ADMIN' &&
    p.role === 'COLLEGE_ADMIN' &&
    actor.scope.authorityId &&
    p.tenantId
  ) {
    const [r] = await tx.$queryRaw<
      Array<{ ok: boolean }>
    >`SELECT EXISTS(SELECT 1 FROM cc_public_college_affiliations WHERE college_id=${p.tenantId}::uuid AND university_id=${actor.scope.authorityId}::uuid AND verification_status='VERIFIED' AND (valid_from IS NULL OR valid_from<=current_date) AND (valid_to IS NULL OR valid_to>=current_date)) AS ok`;
    return !!r?.ok;
  }
  return (
    actor.role === 'COLLEGE_ADMIN' &&
    actor.scope.tenantId === p.tenantId &&
    ['HOD', 'COORDINATOR', 'FACULTY', 'STUDENT'].includes(p.role)
  );
}
async function checkCeiling(tx: IdentityTx, p: GrantProposal) {
  const rs = await tx.$queryRaw<
    Array<{ permission_code: string }>
  >`SELECT permission_code FROM role_permissions WHERE role_code=${p.role}`;
  if (!p.permissions.every((x) => rs.some((r) => r.permission_code === x))) throw forbid();
}
export class GovernanceService {
  constructor(private readonly auth: AuthService) {}
  async propose(raw: string, grant: string, p: GrantProposal, requestId: string) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'identity.grant');
      if (!(await canDelegate(tx, actor, p))) throw forbid();
      await checkCeiling(tx, p);
      const [u] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT EXISTS(SELECT 1 FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE u.id=${p.userId}::uuid AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL) AS ok`;
      if (!u?.ok) throw forbid();
      const [r] = await tx.$queryRaw<
        Array<{ id: string }>
      >`INSERT INTO governance_requests(kind,requested_by,target_tenant_id,target_university_id,proposal,state,reason) VALUES('GRANT',${actor.userId}::uuid,${p.tenantId}::uuid,${p.authorityId}::uuid,${JSON.stringify({ ...p, proposerGrant: actor.grantId })}::jsonb,'PENDING',${p.reason}) RETURNING id`;
      await event(tx, actor.userId, 'GRANT_PROPOSE', 'SUCCESS', requestId, {
        target: p.userId,
        tenant: p.tenantId ?? undefined,
        grant: actor.grantId,
      });
      return r;
    });
  }
  async review(
    raw: string,
    grant: string,
    id: string,
    approve: boolean,
    reason: string,
    requestId: string,
  ) {
    return this.auth.db.transaction(async (tx) => {
      const { s, actor } = await this.auth.requireActor(tx, raw, grant, 'identity.grantApprove');
      const [r] = await tx.$queryRaw<
        Array<{
          requested_by: string;
          proposal: GrantProposal & { proposerGrant: string };
          state: string;
        }>
      >`SELECT requested_by,proposal,state FROM governance_requests WHERE id=${id}::uuid AND kind='GRANT' FOR UPDATE`;
      if (!r || r.state !== 'PENDING') throw conflict();
      const p = r.proposal;
      if (actor.userId === r.requested_by || !(await canDelegate(tx, actor, p))) throw forbid();
      const [proposerAccount] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT EXISTS(SELECT 1 FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE u.id=${r.requested_by}::uuid AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL AND c.mfa_secret IS NOT NULL) AS ok`;
      if (!proposerAccount?.ok) throw forbid();
      const proposer = (await grants(tx, r.requested_by)).find((g) => g.id === p.proposerGrant);
      if (
        !proposer ||
        !proposer.permissions.includes('identity.grant') ||
        !(await canDelegate(tx, actorFrom({ ...s, user_id: r.requested_by }, proposer), p))
      )
        throw forbid();
      await checkCeiling(tx, p);
      if (approve) {
        const [target] = await tx.$queryRaw<
          Array<{ id: string }>
        >`SELECT u.id FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE u.id=${p.userId}::uuid AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL FOR UPDATE OF u`;
        if (!target) throw forbid();
        const duplicate = await tx.$queryRaw<
          Array<{ id: string }>
        >`SELECT id FROM role_grants WHERE user_id=${p.userId}::uuid AND role_code=${p.role} AND tenant_id IS NOT DISTINCT FROM ${p.tenantId}::uuid AND university_id IS NOT DISTINCT FROM ${p.authorityId}::uuid AND department_id IS NOT DISTINCT FROM ${p.departmentId}::uuid AND section_id IS NOT DISTINCT FROM ${p.sectionId}::uuid AND revoked_at IS NULL AND (ends_at IS NULL OR ends_at>now())`;
        if (duplicate.length) throw conflict();
        if (p.tenantId) {
          await tx.$executeRaw`INSERT INTO members(tenant_id,user_id,institution_code,status,joined_on) VALUES(${p.tenantId}::uuid,${p.userId}::uuid,${p.institutionCode},'ACTIVE',current_date) ON CONFLICT(tenant_id,user_id) DO NOTHING`;
          const [m] = await tx.$queryRaw<
            Array<{ status: string }>
          >`SELECT status FROM members WHERE tenant_id=${p.tenantId}::uuid AND user_id=${p.userId}::uuid`;
          if (m?.status !== 'ACTIVE') throw forbid();
        }
        const [g] = await tx.$queryRaw<
          Array<{ id: string }>
        >`INSERT INTO role_grants(user_id,role_code,tenant_id,university_id,department_id,section_id,starts_at,granted_by,approved_by) VALUES(${p.userId}::uuid,${p.role},${p.tenantId}::uuid,${p.authorityId}::uuid,${p.departmentId}::uuid,${p.sectionId}::uuid,now(),${r.requested_by}::uuid,${actor.userId}::uuid) RETURNING id`;
        for (const perm of p.permissions)
          await tx.$executeRaw`INSERT INTO grant_permissions(grant_id,role_code,permission_code) VALUES(${g!.id}::uuid,${p.role},${perm})`;
        await revokeAll(tx, p.userId);
      }
      await tx.$executeRaw`UPDATE governance_requests SET state=${approve ? 'APPROVED' : 'REJECTED'},reviewed_by=${actor.userId}::uuid,reviewed_at=now(),version=version+1,proposal=proposal||jsonb_build_object('reviewReason',${reason}::text) WHERE id=${id}::uuid`;
      await event(tx, actor.userId, 'GRANT_REVIEW', approve ? 'APPROVED' : 'REJECTED', requestId, {
        target: p.userId,
        tenant: p.tenantId ?? undefined,
        grant: actor.grantId,
      });
    });
  }
}
