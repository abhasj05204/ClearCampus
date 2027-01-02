import type { AuthService } from './service.js';
import { HttpError } from '../errors.js';
import { event } from './actions.js';
import { revokeAll } from './session.js';
const deny = () => new HttpError(403, 'FORBIDDEN', 'Operation not permitted');
export class LifecycleService {
  constructor(private readonly auth: AuthService) {}
  async revokeGrant(raw: string, grant: string, id: string, requestId: string) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'identity.grantRevoke');
      const [g] = await tx.$queryRaw<
        Array<{
          user_id: string;
          role_code: string;
          tenant_id: string | null;
          university_id: string | null;
        }>
      >`SELECT user_id,role_code,tenant_id,university_id FROM role_grants WHERE id=${id}::uuid AND revoked_at IS NULL FOR UPDATE`;
      if (!g || g.user_id === actor.userId || g.role_code === 'SUPER_ADMIN') throw deny();
      const allowed =
        actor.role === 'SUPER_ADMIN' ||
        (actor.role === 'COLLEGE_ADMIN' &&
          actor.scope.tenantId === g.tenant_id &&
          ['HOD', 'COORDINATOR', 'FACULTY', 'STUDENT'].includes(g.role_code));
      if (!allowed) throw deny();
      await tx.$executeRaw`UPDATE role_grants SET revoked_at=now(),version=version+1 WHERE id=${id}::uuid`;
      await revokeAll(tx, g.user_id);
      await event(tx, actor.userId, 'GRANT_REVOKE', 'SUCCESS', requestId, {
        target: id,
        tenant: g.tenant_id ?? undefined,
        grant: actor.grantId,
      });
    });
  }
  async membership(
    raw: string,
    grant: string,
    userId: string,
    tenantId: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'LEFT',
    requestId: string,
  ) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'membership.state');
      if (
        actor.role !== 'COLLEGE_ADMIN' ||
        actor.scope.tenantId !== tenantId ||
        actor.userId === userId
      )
        throw deny();
      const [protectedUser] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT EXISTS(SELECT 1 FROM role_grants WHERE user_id=${userId}::uuid AND revoked_at IS NULL AND (role_code='SUPER_ADMIN' OR (role_code='COLLEGE_ADMIN' AND tenant_id=${tenantId}::uuid))) AS ok`;
      if (protectedUser?.ok) throw deny();
      const n =
        await tx.$executeRaw`UPDATE members SET status=${status},left_on=CASE WHEN ${status}='LEFT' THEN current_date ELSE NULL END,version=version+1 WHERE user_id=${userId}::uuid AND tenant_id=${tenantId}::uuid AND status<>'LEFT'`;
      if (!n) throw new HttpError(404, 'NOT_FOUND', 'Membership not found');
      await revokeAll(tx, userId);
      await event(tx, actor.userId, 'MEMBERSHIP_STATE', status, requestId, {
        target: userId,
        tenant: tenantId,
        grant: actor.grantId,
      });
    });
  }
  async account(raw: string, grant: string, userId: string, disabled: boolean, requestId: string) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'identity.grantRevoke');
      if (actor.role !== 'SUPER_ADMIN' || actor.userId === userId) throw deny();
      const [u] = await tx.$queryRaw<
        Array<{ id: string }>
      >`SELECT id FROM users WHERE id=${userId}::uuid FOR UPDATE`;
      if (!u) throw deny();
      const [protectedUser] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT EXISTS(SELECT 1 FROM role_grants WHERE user_id=${userId}::uuid AND role_code='SUPER_ADMIN') AS ok`;
      if (protectedUser?.ok) throw deny();
      await tx.$executeRaw`UPDATE users SET disabled_at=CASE WHEN ${disabled} THEN now() ELSE NULL END WHERE id=${userId}::uuid`;
      await revokeAll(tx, userId);
      await event(tx, actor.userId, 'ACCOUNT_STATE', disabled ? 'SUSPENDED' : 'ACTIVE', requestId, {
        target: userId,
        grant: actor.grantId,
      });
    });
  }
  async search(raw: string, grant: string, q: string, limit: number, after?: string) {
    return this.auth.db.transaction(async (tx) => {
      const { actor } = await this.auth.requireActor(tx, raw, grant, 'membership.list');
      if (actor.role !== 'COLLEGE_ADMIN' || !actor.scope.tenantId) throw deny();
      return tx.$queryRaw`SELECT u.id,u.display_name,m.status FROM users u JOIN members m ON m.user_id=u.id WHERE m.tenant_id=${actor.scope.tenantId}::uuid AND strpos(lower(u.display_name),lower(${q}))>0 AND (${after ?? null}::uuid IS NULL OR u.id>${after ?? null}::uuid) ORDER BY u.id LIMIT ${limit}`;
    });
  }
}
