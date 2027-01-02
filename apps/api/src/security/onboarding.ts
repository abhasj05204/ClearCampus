import type { AuthService } from './service.js';
import type { ActivationProposal } from '@clearcampus/validation';
import type { IdentityTx } from '@clearcampus/database';
import { HttpError } from '../errors.js';
import { event } from './actions.js';
import { grants } from './session.js';
const deny = () => new HttpError(403, 'FORBIDDEN', 'Institutional activation not permitted');
async function eligible(tx: IdentityTx, p: ActivationProposal) {
  const [r] = await tx.$queryRaw<
    Array<{ ok: boolean }>
  >`SELECT EXISTS(SELECT 1 FROM cc_public_colleges c JOIN cc_public_college_affiliations a ON a.college_id=c.id JOIN cc_public_college_programs cp ON cp.college_id=c.id AND cp.university_id=a.university_id WHERE c.id=${p.collegeId}::uuid AND a.university_id=${p.authorityId}::uuid AND c.status='ACTIVE' AND (a.valid_from IS NULL OR a.valid_from<=current_date) AND (a.valid_to IS NULL OR a.valid_to>=current_date)) AS ok`;
  return !!r?.ok;
}
export class OnboardingService {
  constructor(private readonly auth: AuthService) {}
  async propose(raw: string, grant: string, p: ActivationProposal, requestId: string) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'tenant.activate');
      if (actor.role !== 'SUPER_ADMIN' || (p.action !== 'SUSPEND' && !(await eligible(tx, p))))
        throw deny();
      const [tenant] = await tx.$queryRaw<
        Array<{ state: string; version: number }>
      >`SELECT state,version FROM tenants WHERE id=${p.collegeId}::uuid`;
      if (
        (p.action === 'SUSPEND' && tenant?.state !== 'ACTIVE') ||
        (p.action === 'RESTORE' && tenant?.state !== 'SUSPENDED') ||
        (p.action === 'ACTIVATE' && tenant && tenant.state !== 'PENDING')
      )
        throw new HttpError(409, 'STATE_CONFLICT', 'Institution state changed');
      const [r] = await tx.$queryRaw<
        Array<{ id: string }>
      >`INSERT INTO governance_requests(kind,requested_by,target_tenant_id,target_university_id,proposal,state,reason) VALUES('ACTIVATE',${actor.userId}::uuid,${p.collegeId}::uuid,${p.authorityId}::uuid,${JSON.stringify({ ...p, tenantVersion: tenant?.version ?? null, proposerGrant: actor.grantId })}::jsonb,'PENDING',${p.reason}) RETURNING id`;
      await event(tx, actor.userId, 'TENANT_PROPOSE', 'SUCCESS', requestId, {
        target: p.collegeId,
        tenant: p.collegeId,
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
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'tenant.activate');
      if (actor.role !== 'SUPER_ADMIN') throw deny();
      const [r] = await tx.$queryRaw<
        Array<{
          requested_by: string;
          proposal: ActivationProposal & { proposerGrant: string; tenantVersion?: number | null };
          state: string;
        }>
      >`SELECT requested_by,proposal,state FROM governance_requests WHERE id=${id}::uuid AND kind='ACTIVATE' FOR UPDATE`;
      if (!r || r.state !== 'PENDING')
        throw new HttpError(409, 'STATE_CONFLICT', 'Request not pending');
      if (r.requested_by === actor.userId) throw deny();
      const [u] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT EXISTS(SELECT 1 FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE u.id=${r.requested_by}::uuid AND u.disabled_at IS NULL AND c.verified_at IS NOT NULL AND c.mfa_secret IS NOT NULL) AS ok`;
      const g = (await grants(tx, r.requested_by)).find((x) => x.id === r.proposal.proposerGrant);
      if (
        !u?.ok ||
        g?.role_code !== 'SUPER_ADMIN' ||
        !g.permissions.includes('tenant.activate') ||
        (r.proposal.action !== 'SUSPEND' && !(await eligible(tx, r.proposal)))
      )
        throw deny();
      if (approve) {
        const action = r.proposal.action ?? 'ACTIVATE';
        const count =
          action === 'ACTIVATE'
            ? await tx.$executeRaw`INSERT INTO tenants(id,state,activated_by,activated_at) VALUES(${r.proposal.collegeId}::uuid,'ACTIVE',${actor.userId}::uuid,now()) ON CONFLICT(id) DO UPDATE SET state='ACTIVE',activated_by=excluded.activated_by,activated_at=now(),version=tenants.version+1 WHERE tenants.state='PENDING' AND tenants.version=${r.proposal.tenantVersion ?? null}::integer`
            : await tx.$executeRaw`UPDATE tenants SET state=${action === 'SUSPEND' ? 'SUSPENDED' : 'ACTIVE'},version=version+1 WHERE id=${r.proposal.collegeId}::uuid AND state=${action === 'SUSPEND' ? 'ACTIVE' : 'SUSPENDED'} AND version=${r.proposal.tenantVersion ?? null}::integer`;
        if (!count) throw new HttpError(409, 'STATE_CONFLICT', 'Institution state changed');
        if (action === 'SUSPEND') {
          // Invalidate all member sessions, not just current tenant selections. Users can sign in again for unrelated active grants.
          await tx.$executeRaw`UPDATE users SET auth_epoch=auth_epoch+1 WHERE id IN (SELECT user_id FROM members WHERE tenant_id=${r.proposal.collegeId}::uuid)`;
          await tx.$executeRaw`UPDATE sessions SET revoked_at=now() WHERE revoked_at IS NULL AND user_id IN (SELECT user_id FROM members WHERE tenant_id=${r.proposal.collegeId}::uuid)`;
          await tx.$executeRaw`UPDATE auth_private.action_tokens SET consumed_at=now() WHERE consumed_at IS NULL AND purpose IN ('MFA_LOGIN','MFA_ENROLL','RESET') AND user_id IN (SELECT user_id FROM members WHERE tenant_id=${r.proposal.collegeId}::uuid)`;
        }
      }
      await tx.$executeRaw`UPDATE governance_requests SET state=${approve ? 'APPROVED' : 'REJECTED'},reviewed_by=${actor.userId}::uuid,reviewed_at=now(),version=version+1,proposal=proposal||jsonb_build_object('reviewReason',${reason}::text) WHERE id=${id}::uuid`;
      await event(tx, actor.userId, 'TENANT_REVIEW', approve ? 'APPROVED' : 'REJECTED', requestId, {
        target: r.proposal.collegeId,
        tenant: r.proposal.collegeId,
        grant: actor.grantId,
      });
    });
  }
  async audit(raw: string, grant: string, limit: number, before?: string) {
    return this.auth.db.transaction(async (tx) => {
      const s = await this.auth.session(tx, raw);
      const g = (await grants(tx, s.user_id)).find((x) => x.id === grant);
      if (!g) throw deny();
      const privileged = [
        'SUPER_ADMIN',
        'COLLEGE_ADMIN',
        'HOD',
        'COORDINATOR',
        'UNIVERSITY_ADMIN',
      ].includes(g.role_code);
      if (privileged && !s.mfa_at) throw deny();
      if (g.role_code !== 'SUPER_ADMIN') {
        if (!g.tenant_id || !g.permissions.includes('audit.scoped')) throw deny();
        // Existing identity events do not contain reliable department/section identifiers.
        // For narrow roles expose own activity only; never infer wider visibility from role names.
        return tx.$queryRaw`SELECT id,actor_id,action,outcome,occurred_at,target_ref,tenant_id
          FROM auth_private.security_events WHERE tenant_id=${g.tenant_id}::uuid
          AND (${g.role_code}='COLLEGE_ADMIN' OR actor_id=${s.user_id}::uuid)
          AND (${before ?? null}::timestamptz IS NULL OR occurred_at<${before ?? null}::timestamptz)
          ORDER BY occurred_at DESC,id DESC LIMIT ${limit}`;
      }
      if (
        !g.permissions.includes('audit.platform') ||
        !s.mfa_at ||
        Date.now() - s.reauthenticated_at.getTime() > 300000
      )
        throw deny();
      return tx.$queryRaw`SELECT id,actor_id,action,outcome,request_id,occurred_at,target_ref,tenant_id,acting_grant_id FROM auth_private.security_events WHERE (${before ?? null}::timestamptz IS NULL OR occurred_at<${before ?? null}::timestamptz) ORDER BY occurred_at DESC,id DESC LIMIT ${limit}`;
    });
  }
}
