import { randomBytes, randomUUID } from 'node:crypto';
import type { IdentityDatabase, IdentityTx } from '@clearcampus/database';
import type { VerifiedActor } from '@clearcampus/types';
import { HttpError } from '../errors.js';
import {
  activeSession,
  actorFrom,
  grants,
  newSession,
  revokeAll,
  type Session,
} from './session.js';
import { consumeAction, event, issueAction, throttle } from './actions.js';
import {
  base32,
  csrf,
  digest,
  dummyHash,
  equal,
  matchingStep,
  passwordHash,
  passwordMatches,
  seal,
  unseal,
  token,
} from './crypto.js';
import type { MailTransport } from './mail.js';
import { AuthOutbox } from './outbox.js';
const denied = () => new HttpError(401, 'AUTH_REQUIRED', 'Authentication failed');
const forbidden = () => new HttpError(403, 'FORBIDDEN', 'Permission denied');
type Credential = {
  user_id: string;
  password_hash: string;
  verified_at: Date | null;
  mfa_secret: string | null;
  mfa_last_step: bigint | null;
  disabled_at: Date | null;
};
const privileged = (role: string) =>
  ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'COLLEGE_ADMIN', 'HOD', 'COORDINATOR'].includes(role);
export class AuthService {
  readonly outbox: AuthOutbox;
  constructor(
    readonly db: IdentityDatabase,
    mail: MailTransport,
    private readonly mfaKey: Buffer,
  ) {
    if (mfaKey.length !== 32) throw new Error('MFA key must be 32 bytes');
    this.outbox = new AuthOutbox(db, mail, mfaKey);
  }
  async recordDenied(requestId: string) {
    await this.db.transaction((tx) => event(tx, null, 'AUTHORIZATION', 'DENIED', requestId));
  }
  async limit(key: string, max: number, seconds = 900) {
    if (!(await this.db.transaction((tx) => throttle(tx, key, max, seconds))))
      throw new HttpError(429, 'RATE_LIMITED', 'Try again later');
  }
  async session(tx: IdentityTx, raw: string) {
    const s = await activeSession(tx, raw);
    if (!s) throw denied();
    return s;
  }
  async login(email: string, password: string, requestId: string) {
    await this.limit('login:' + email, 8);
    const result = await this.db.transaction(async (tx) => {
      await tx.$queryRaw`SELECT u.id FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE c.email=${email} FOR UPDATE OF u`;
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT c.*,u.disabled_at FROM auth_private.credentials c JOIN users u ON u.id=c.user_id WHERE c.email=${email} FOR UPDATE OF c,u`;
      const good = await passwordMatches(password, c?.password_hash ?? dummyHash);
      if (!c || !good || !c.verified_at || c.disabled_at) {
        await event(tx, c?.user_id ?? null, 'LOGIN', 'DENIED', requestId);
        return null;
      }
      await event(tx, c.user_id, 'LOGIN_PASSWORD', 'SUCCESS', requestId);
      if (c.mfa_secret) return { challenge: await issueAction(tx, c.user_id, 'MFA_LOGIN', 5) };
      return newSession(tx, c.user_id, false);
    });
    if (!result) throw denied();
    return result;
  }
  async loginMfa(challenge: string, code: string, requestId: string) {
    await this.limit('mfa:' + challenge, 5, 300);
    const result = await this.db.transaction(async (tx) => {
      const a = await consumeAction(tx, challenge, 'MFA_LOGIN');
      if (!a?.user_id) return null;
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT c.*,u.disabled_at FROM auth_private.credentials c JOIN users u ON u.id=c.user_id WHERE c.user_id=${a.user_id}::uuid FOR UPDATE OF c,u`;
      if (!c?.mfa_secret || c.disabled_at || !c.verified_at) return null;
      const step = matchingStep(unseal(c.mfa_secret, this.mfaKey), code);
      let valid = step !== null && (c.mfa_last_step === null || BigInt(step) > c.mfa_last_step);
      if (valid)
        await tx.$executeRaw`UPDATE auth_private.credentials SET mfa_last_step=${step} WHERE user_id=${c.user_id}::uuid`;
      else
        valid =
          (await tx.$executeRaw`UPDATE auth_private.recovery_codes SET used_at=now() WHERE user_id=${c.user_id}::uuid AND code_hash=${digest(code)} AND used_at IS NULL`) ===
          1;
      await event(tx, c.user_id, 'MFA_LOGIN', valid ? 'SUCCESS' : 'DENIED', requestId);
      return valid ? newSession(tx, c.user_id, true) : null;
    });
    if (!result) throw denied();
    return result;
  }
  async current(raw: string) {
    return this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      const gs = await grants(tx, s.user_id);
      return {
        id: s.user_id,
        email: s.email,
        name: s.display_name,
        csrf: csrf(raw),
        mfaVerified: !!s.mfa_at,
        grants: gs.map((g) => ({
          ...g,
          permissions: privileged(g.role_code) && !s.mfa_at ? [] : g.permissions,
        })),
      };
    });
  }
  async verifySession(raw: string, grant: string): Promise<VerifiedActor | null> {
    return this.withVerifiedActor(raw, grant, async (actor) => actor);
  }
  async withVerifiedActor<T>(
    raw: string,
    grant: string,
    work: (actor: VerifiedActor) => Promise<T>,
  ): Promise<T | null> {
    return this.db.transaction(async (tx) => {
      const s = await activeSession(tx, raw);
      if (!s) return null;
      const g = (await grants(tx, s.user_id)).find((x) => x.id === grant);
      if (!g || (privileged(g.role_code) && !s.mfa_at)) return null;
      return work(actorFrom(s, g));
    });
  }
  async requireActor(
    tx: IdentityTx,
    raw: string,
    grant: string,
    permission: string,
  ): Promise<{ s: Session; actor: VerifiedActor }> {
    const s = await this.session(tx, raw);
    const g = (await grants(tx, s.user_id)).find((x) => x.id === grant);
    if (
      !g ||
      !g.permissions.includes(permission) ||
      !s.mfa_at ||
      Date.now() - s.reauthenticated_at.getTime() > 300000
    )
      throw forbidden();
    return { s, actor: actorFrom(s, g) };
  }
  async logout(raw: string, all: boolean, requestId: string) {
    await this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      if (all) await revokeAll(tx, s.user_id);
      else await tx.$executeRaw`UPDATE sessions SET revoked_at=now() WHERE id=${s.id}::uuid`;
      await event(tx, s.user_id, 'LOGOUT', 'SUCCESS', requestId);
    });
  }
  async listSessions(raw: string) {
    return this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      return tx.$queryRaw`SELECT id,created_at,expires_at,mfa_at FROM sessions WHERE user_id=${s.user_id}::uuid AND revoked_at IS NULL AND expires_at>now() ORDER BY created_at DESC LIMIT 100`;
    });
  }
  async revokeSession(raw: string, id: string, requestId: string) {
    await this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      await tx.$executeRaw`UPDATE sessions SET revoked_at=now() WHERE id=${id}::uuid AND user_id=${s.user_id}::uuid AND revoked_at IS NULL`;
      await event(tx, s.user_id, 'SESSION_REVOKE', 'SUCCESS', requestId);
    });
  }
  async requestEmail(email: string, purpose: 'VERIFY' | 'RESET', requestId: string) {
    await this.limit('mail:' + purpose + ':' + email, 3, 3600);
    await this.db.transaction(async (tx) => {
      await tx.$queryRaw`SELECT u.id FROM users u JOIN auth_private.credentials c ON c.user_id=u.id WHERE c.email=${email} FOR UPDATE OF u`;
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT c.*,u.disabled_at FROM auth_private.credentials c JOIN users u ON u.id=c.user_id WHERE c.email=${email} FOR UPDATE OF c`;
      if (
        !c ||
        c.disabled_at ||
        (purpose === 'VERIFY' && c.verified_at) ||
        (purpose === 'RESET' && !c.verified_at)
      )
        return null;
      await tx.$executeRaw`UPDATE auth_private.action_tokens SET consumed_at=now() WHERE user_id=${c.user_id}::uuid AND purpose=${purpose} AND consumed_at IS NULL`;
      const raw = await issueAction(tx, c.user_id, purpose, 30);
      await event(tx, c.user_id, 'EMAIL_' + purpose, 'REQUESTED', requestId);
      await this.outbox.queue(tx, { to: email, purpose, token: raw });
    });
  }
  async verifyEmail(raw: string, requestId: string) {
    await this.db.transaction(async (tx) => {
      const a = await consumeAction(tx, raw, 'VERIFY');
      if (!a?.user_id) throw denied();
      await tx.$executeRaw`UPDATE auth_private.credentials SET verified_at=now() WHERE user_id=${a.user_id}::uuid`;
      await tx.$executeRaw`UPDATE identities SET email_verified_at=now() WHERE user_id=${a.user_id}::uuid AND issuer='clearcampus-local'`;
      await event(tx, a.user_id, 'EMAIL_VERIFY', 'SUCCESS', requestId);
    });
  }
  async resetPassword(raw: string, password: string, requestId: string) {
    const hash = await passwordHash(password);
    await this.db.transaction(async (tx) => {
      const a = await consumeAction(tx, raw, 'RESET');
      if (!a?.user_id) throw denied();
      const [account] = await tx.$queryRaw<
        Array<{ ok: boolean }>
      >`SELECT disabled_at IS NULL AS ok FROM users WHERE id=${a.user_id}::uuid`;
      if (!account?.ok) throw denied();
      await tx.$executeRaw`UPDATE auth_private.credentials SET password_hash=${hash} WHERE user_id=${a.user_id}::uuid`;
      await revokeAll(tx, a.user_id);
      await event(tx, a.user_id, 'PASSWORD_RESET', 'SUCCESS', requestId);
      const [recipient] = await tx.$queryRaw<
        Array<{ email: string }>
      >`SELECT email FROM auth_private.credentials WHERE user_id=${a.user_id}::uuid`;
      if (recipient)
        await this.outbox.queue(tx, { to: recipient.email, purpose: 'SECURITY' }, 1440);
    });
  }
  async changePassword(raw: string, old: string, password: string, requestId: string) {
    const hash = await passwordHash(password);
    await this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT * FROM auth_private.credentials WHERE user_id=${s.user_id}::uuid FOR UPDATE`;
      if (!c || !(await passwordMatches(old, c.password_hash)) || (c.mfa_secret && !s.mfa_at))
        throw denied();
      await tx.$executeRaw`UPDATE auth_private.credentials SET password_hash=${hash} WHERE user_id=${s.user_id}::uuid`;
      await revokeAll(tx, s.user_id);
      await event(tx, s.user_id, 'PASSWORD_CHANGE', 'SUCCESS', requestId);
      await this.outbox.queue(tx, { to: s.email, purpose: 'SECURITY' }, 1440);
    });
  }
  async reauthenticate(raw: string, password: string, code: string, requestId: string) {
    await this.limit('reauth:' + raw, 5, 300);
    const result = await this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT * FROM auth_private.credentials WHERE user_id=${s.user_id}::uuid FOR UPDATE`;
      if (!c?.mfa_secret || !(await passwordMatches(password, c.password_hash))) return null;
      const step = matchingStep(unseal(c.mfa_secret, this.mfaKey), code);
      if (step === null || (c.mfa_last_step !== null && BigInt(step) <= c.mfa_last_step))
        return null;
      await tx.$executeRaw`UPDATE auth_private.credentials SET mfa_last_step=${step} WHERE user_id=${s.user_id}::uuid`;
      await tx.$executeRaw`UPDATE sessions SET revoked_at=now() WHERE id=${s.id}::uuid`;
      await event(tx, s.user_id, 'REAUTHENTICATE', 'SUCCESS', requestId);
      return newSession(tx, s.user_id, true);
    });
    if (!result) throw denied();
    return result;
  }
  async disableMfa(raw: string, password: string, code: string, requestId: string) {
    await this.limit('mfa-disable:' + raw, 5, 300);
    const result = await this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      // Even a currently suspended or unselected privileged grant prevents removing MFA.
      const [privilege] = await tx.$queryRaw<Array<{ ok: boolean }>>`
        SELECT EXISTS(SELECT 1 FROM role_grants WHERE user_id=${s.user_id}::uuid
          AND revoked_at IS NULL AND (ends_at IS NULL OR ends_at>now())
          AND role_code IN ('SUPER_ADMIN','UNIVERSITY_ADMIN','COLLEGE_ADMIN','HOD','COORDINATOR')) AS ok`;
      if (privilege?.ok) throw forbidden();
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT * FROM auth_private.credentials WHERE user_id=${s.user_id}::uuid FOR UPDATE`;
      if (
        !c?.mfa_secret ||
        !s.mfa_at ||
        Date.now() - s.reauthenticated_at.getTime() > 300000 ||
        !(await passwordMatches(password, c.password_hash))
      )
        return false;
      const step = matchingStep(unseal(c.mfa_secret, this.mfaKey), code);
      if (step === null || (c.mfa_last_step !== null && BigInt(step) <= c.mfa_last_step))
        return false;
      await tx.$executeRaw`UPDATE auth_private.credentials SET mfa_secret=NULL,mfa_last_step=NULL WHERE user_id=${s.user_id}::uuid`;
      await tx.$executeRaw`UPDATE auth_private.recovery_codes SET used_at=now() WHERE user_id=${s.user_id}::uuid AND used_at IS NULL`;
      await revokeAll(tx, s.user_id);
      await event(tx, s.user_id, 'MFA_DISABLE', 'SUCCESS', requestId);
      await this.outbox.queue(tx, { to: s.email, purpose: 'SECURITY' }, 1440);
      return true;
    });
    if (!result) throw denied();
  }
  async beginMfa(raw: string, password: string) {
    return this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      const [c] = await tx.$queryRaw<
        Credential[]
      >`SELECT * FROM auth_private.credentials WHERE user_id=${s.user_id}::uuid`;
      if (!c || c.mfa_secret || !(await passwordMatches(password, c.password_hash))) throw denied();
      const key = randomBytes(20);
      const challenge = await issueAction(tx, s.user_id, 'MFA_ENROLL', 5, {
        secret: seal(key, this.mfaKey),
        session: s.id,
      });
      return { secret: base32(key), challenge };
    });
  }
  async finishMfa(raw: string, challenge: string, code: string, requestId: string) {
    await this.limit('enroll:' + challenge, 5, 300);
    return this.db.transaction(async (tx) => {
      const s = await this.session(tx, raw);
      const a = await consumeAction(tx, challenge, 'MFA_ENROLL');
      if (
        !a ||
        a.user_id !== s.user_id ||
        a.payload.session !== s.id ||
        typeof a.payload.secret !== 'string'
      )
        throw denied();
      const step = matchingStep(unseal(a.payload.secret, this.mfaKey), code);
      if (step === null) throw denied();
      const n =
        await tx.$executeRaw`UPDATE auth_private.credentials SET mfa_secret=${a.payload.secret},mfa_last_step=${step} WHERE user_id=${s.user_id}::uuid AND mfa_secret IS NULL`;
      if (n !== 1) throw forbidden();
      const codes = Array.from({ length: 8 }, () => token());
      for (const c of codes)
        await tx.$executeRaw`INSERT INTO auth_private.recovery_codes(user_id,code_hash) VALUES(${s.user_id}::uuid,${digest(c)})`;
      await revokeAll(tx, s.user_id);
      await event(tx, s.user_id, 'MFA_ENROLL', 'SUCCESS', requestId);
      return { ...(await newSession(tx, s.user_id, true)), recoveryCodes: codes };
    });
  }
  private async insertInvitation(
    tx: IdentityTx,
    actor: VerifiedActor,
    tenant: string,
    email: string,
    role: string,
    ttl: number,
    requestId: string,
  ) {
    const token = await issueAction(tx, null, 'INVITE', ttl, {
      email,
      tenant,
      issuer: actor.userId,
    });
    const [inv] = await tx.$queryRaw<
      Array<{ id: string }>
    >`INSERT INTO invitations(tenant_id,email,token_hash,requested_role,issued_by,expires_at) VALUES(${tenant}::uuid,${email},${digest(token)},${role},${actor.userId}::uuid,now()+${ttl}*interval '1 minute') RETURNING id`;
    await event(tx, actor.userId, 'INVITE_CREATE', 'SUCCESS', requestId, {
      target: inv!.id,
      tenant,
      grant: actor.grantId,
    });
    await this.outbox.queue(tx, { to: email, purpose: 'INVITE', token }, ttl);
    return { id: inv!.id };
  }
  async invite(
    raw: string,
    grant: string,
    tenant: string,
    email: string,
    role: string,
    ttl: number,
    requestId: string,
  ) {
    await this.limit('invite:' + grant, 20, 3600);
    const invitation = await this.db.transaction(async (tx) => {
      const { actor } = await this.requireActor(tx, raw, grant, 'identity.grant');
      if (actor.role !== 'COLLEGE_ADMIN' || actor.scope.tenantId !== tenant) throw forbidden();
      return this.insertInvitation(tx, actor, tenant, email, role, ttl, requestId);
    });
    return { id: invitation.id };
  }
  async listInvitations(raw: string, grant: string, limit: number, after?: string) {
    return this.db.transaction(async (tx) => {
      const { actor } = await this.requireActor(tx, raw, grant, 'identity.grant');
      if (actor.role !== 'COLLEGE_ADMIN' || !actor.scope.tenantId) throw forbidden();
      return tx.$queryRaw`SELECT id,email,requested_role,expires_at,claimed_at,revoked_at FROM invitations WHERE tenant_id=${actor.scope.tenantId}::uuid AND (${after ?? null}::uuid IS NULL OR id>${after ?? null}::uuid) ORDER BY id LIMIT ${limit}`;
    });
  }
  async cancelInvitation(
    raw: string,
    grant: string,
    id: string,
    renew: boolean,
    requestId: string,
  ) {
    await this.limit('invite-change:' + grant, 20, 3600);
    const message = await this.db.transaction(async (tx) => {
      const { actor } = await this.requireActor(tx, raw, grant, 'identity.grant');
      if (actor.role !== 'COLLEGE_ADMIN' || !actor.scope.tenantId) throw forbidden();
      const [inv] = await tx.$queryRaw<
        Array<{ email: string; requested_role: string; revoked_at: Date | null }>
      >`SELECT email,requested_role,revoked_at FROM invitations WHERE id=${id}::uuid AND tenant_id=${actor.scope.tenantId}::uuid AND claimed_at IS NULL FOR UPDATE`;
      if (!inv || inv.revoked_at) throw new HttpError(404, 'NOT_FOUND', 'Invitation unavailable');
      await tx.$executeRaw`UPDATE invitations SET revoked_at=now() WHERE id=${id}::uuid`;
      await event(tx, actor.userId, 'INVITE_CANCEL', 'SUCCESS', requestId, {
        target: id,
        tenant: actor.scope.tenantId,
        grant: actor.grantId,
      });
      return renew
        ? this.insertInvitation(
            tx,
            actor,
            actor.scope.tenantId,
            inv.email,
            inv.requested_role,
            1440,
            requestId,
          )
        : null;
    });
    return { ok: true, ...(message ? { id: message.id } : {}) };
  }
  private async claimInvitation(tx: IdentityTx, raw: string) {
    const a = await consumeAction(tx, raw, 'INVITE');
    if (!a || typeof a.payload.email !== 'string' || typeof a.payload.tenant !== 'string')
      throw denied();
    const [inv] = await tx.$queryRaw<
      Array<{ id: string; email: string; tenant_id: string }>
    >`SELECT i.id,i.email,i.tenant_id FROM invitations i JOIN tenants t ON t.id=i.tenant_id AND t.state='ACTIVE' WHERE i.token_hash=${digest(raw)} AND i.claimed_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>now() FOR UPDATE OF i`;
    if (!inv || inv.email !== a.payload.email || inv.tenant_id !== a.payload.tenant) throw denied();
    return inv;
  }
  async claim(raw: string, name: string, password: string, requestId: string) {
    const hash = await passwordHash(password);
    await this.db.transaction(async (tx) => {
      const inv = await this.claimInvitation(tx, raw);
      const [existing] = await tx.$queryRaw<
        Array<{ id: string }>
      >`SELECT user_id AS id FROM auth_private.credentials WHERE email=${inv.email}`;
      if (existing) throw new HttpError(409, 'STATE_CONFLICT', 'Sign in to accept this invitation');
      const id = randomUUID();
      await tx.$executeRaw`INSERT INTO users(id,display_name,email) VALUES(${id}::uuid,${name},${inv.email})`;
      await tx.$executeRaw`INSERT INTO auth_private.credentials(user_id,email,password_hash,verified_at) VALUES(${id}::uuid,${inv.email},${hash},now())`;
      await tx.$executeRaw`INSERT INTO identities(user_id,issuer,subject,email_verified_at) VALUES(${id}::uuid,'clearcampus-local',${id},now())`;
      await tx.$executeRaw`UPDATE invitations SET claimed_by=${id}::uuid,claimed_at=now() WHERE id=${inv.id}::uuid`;
      await event(tx, id, 'INVITE_CLAIM', 'SUCCESS', requestId, {
        target: inv.id,
        tenant: inv.tenant_id,
      });
    });
  }
  async claimExisting(sessionToken: string, raw: string, requestId: string) {
    await this.db.transaction(async (tx) => {
      const s = await this.session(tx, sessionToken);
      const inv = await this.claimInvitation(tx, raw);
      if (inv.email !== s.email) throw denied();
      await tx.$executeRaw`UPDATE invitations SET claimed_by=${s.user_id}::uuid,claimed_at=now() WHERE id=${inv.id}::uuid`;
      await event(tx, s.user_id, 'INVITE_CLAIM', 'SUCCESS', requestId, {
        target: inv.id,
        tenant: inv.tenant_id,
      });
    });
  }
  async verifyCsrf(raw: string, provided: string) {
    return (
      equal(csrf(raw), provided) &&
      this.db.transaction(async (tx) => {
        const s = await this.session(tx, raw);
        const [r] = await tx.$queryRaw<
          Array<{ csrf_hash: string }>
        >`SELECT csrf_hash FROM auth_private.session_state WHERE session_id=${s.id}::uuid`;
        return !!r && equal(r.csrf_hash, digest(provided));
      })
    );
  }
}
