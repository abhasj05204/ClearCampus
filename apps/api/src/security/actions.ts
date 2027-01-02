import type { IdentityTx } from '@clearcampus/database';
import { digest, token } from './crypto.js';
export async function issueAction(
  tx: IdentityTx,
  user: string | null,
  purpose: string,
  ttl: number,
  payload: Record<string, unknown> = {},
) {
  const raw = token();
  await tx.$executeRaw`INSERT INTO auth_private.action_tokens(token_hash,user_id,purpose,payload,expires_at)
 VALUES(${digest(raw)},${user}::uuid,${purpose},${JSON.stringify(payload)}::jsonb,now()+${ttl}*interval '1 minute')`;
  return raw;
}
export async function consumeAction(tx: IdentityTx, raw: string, purpose: string) {
  // Lock user before consuming its action, matching revokeAll and authenticated sessions.
  await tx.$queryRaw`SELECT u.id FROM users u JOIN auth_private.action_tokens a ON a.user_id=u.id WHERE a.token_hash=${digest(raw)} AND a.purpose=${purpose} FOR UPDATE OF u`;
  const [r] = await tx.$queryRaw<
    Array<{ user_id: string | null; payload: Record<string, unknown> }>
  >`UPDATE auth_private.action_tokens SET consumed_at=now()
 WHERE token_hash=${digest(raw)} AND purpose=${purpose} AND consumed_at IS NULL AND expires_at>now() RETURNING user_id,payload`;
  return r ?? null;
}
export async function event(
  tx: IdentityTx,
  actor: string | null,
  action: string,
  outcome: string,
  requestId: string,
  scope?: { target: string; tenant?: string; grant?: string },
) {
  await tx.$executeRaw`INSERT INTO auth_private.security_events(actor_id,action,outcome,request_id,target_ref,tenant_id,acting_grant_id) VALUES(${actor}::uuid,${action},${outcome},${requestId},${scope?.target ?? null},${scope?.tenant ?? null}::uuid,${scope?.grant ?? null}::uuid)`;
}
export async function throttle(tx: IdentityTx, key: string, limit: number, seconds: number) {
  const [r] = await tx.$queryRaw<
    Array<{ attempts: number }>
  >`INSERT INTO auth_private.rate_buckets(bucket,window_start,attempts) VALUES(${digest(key)},now(),1)
 ON CONFLICT(bucket) DO UPDATE SET window_start=CASE WHEN auth_private.rate_buckets.window_start<=now()-${seconds}*interval '1 second' THEN now() ELSE auth_private.rate_buckets.window_start END,
 attempts=CASE WHEN auth_private.rate_buckets.window_start<=now()-${seconds}*interval '1 second' THEN 1 ELSE LEAST(auth_private.rate_buckets.attempts+1,2147483647) END RETURNING attempts`;
  return (r?.attempts ?? Infinity) <= limit;
}
