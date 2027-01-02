import type {
  Authenticator,
  ResourceAuthorization,
  VerifiedActor,
  Scope,
} from '@clearcampus/types';
import { HttpError } from './errors.js';

// F04 contract only: an unconfigured verifier or resource decision can never grant access.
export async function verifyActor(
  authenticator: Authenticator | undefined,
  session: string | undefined,
  actingGrant: string | undefined,
): Promise<VerifiedActor> {
  if (!authenticator || !session || !actingGrant)
    throw new HttpError(401, 'AUTH_REQUIRED', 'Authentication required');
  const actor = await authenticator.verifySession(session, actingGrant);
  if (!actor || actor.grantId !== actingGrant || actor.expiresAt <= Date.now())
    throw new HttpError(401, 'AUTH_REQUIRED', 'Authentication required');
  return actor;
}
export async function authorizeResource(
  policy: ResourceAuthorization | undefined,
  actor: VerifiedActor,
  permission: string,
  resource: Readonly<{ kind: string; id: string; scope: Scope }>,
): Promise<void> {
  if (actor.expiresAt <= Date.now())
    throw new HttpError(401, 'AUTH_REQUIRED', 'Authentication required');
  if (
    !policy ||
    !actor.permissions.includes(permission) ||
    !(await policy.permits(actor, permission, resource))
  )
    throw new HttpError(403, 'FORBIDDEN', 'Permission denied');
}
