import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  authSchemas,
  grantProposalSchema,
  grantReviewSchema,
  catalogPublishSchema,
  catalogReviewSchema,
  membershipStateSchema,
  accountStateSchema,
  userSearchSchema,
  reauthSchema,
  activationSchema,
  auditQuerySchema,
  type ApiEnv,
} from '@clearcampus/validation';
import { HttpError } from '../errors.js';
import type { AuthService } from './service.js';
import { GovernanceService } from './governance.js';
import { digest } from './crypto.js';
import { LifecycleService } from './lifecycle.js';
import { OnboardingService } from './onboarding.js';
import type { ScopedAcademicAccess } from './resource.js';

function parse<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  value: unknown,
): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, 'INVALID_BODY', 'Invalid request body');
  return result.data;
}
export function authRouter(
  config: ApiEnv,
  service?: AuthService,
  resources?: ScopedAcademicAccess,
) {
  const router = Router();
  const cookie = config.NODE_ENV === 'production' ? '__Host-cc_session' : 'cc_session';
  const options = {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };
  const raw = (req: Request) => {
    const m = (req.get('cookie') ?? '')
      .split(';')
      .map((x) => x.trim())
      .filter((x) => x.startsWith(cookie + '='));
    if (m.length !== 1) throw new HttpError(401, 'AUTH_REQUIRED', 'Authentication required');
    const v = m[0]!.slice(cookie.length + 1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(v))
      throw new HttpError(401, 'AUTH_REQUIRED', 'Authentication required');
    return v;
  };
  const auth = () => {
    if (!service) throw new HttpError(503, 'AUTH_UNAVAILABLE', 'Authentication is not configured');
    return service;
  };
  const requestId = (res: Response) => res.locals.requestId as string;
  const grant = (req: Request) =>
    parse(authSchemas.context, { grantId: req.get('X-Acting-Grant') }).grantId;
  const session = (
    res: Response,
    value: { raw: string; csrf: string; recoveryCodes?: string[] },
  ) => {
    res.cookie(cookie, value.raw, { ...options, maxAge: 12 * 3600 * 1000 });
    res.json({
      csrf: value.csrf,
      ...(value.recoveryCodes ? { recoveryCodes: value.recoveryCodes } : {}),
    });
  };
  const secure = async (req: Request) => {
    const a = auth(),
      t = raw(req);
    if (!(await a.verifyCsrf(t, req.get('X-CSRF-Token') ?? '')))
      throw new HttpError(403, 'CSRF_DENIED', 'Invalid CSRF token');
    return t;
  };
  router.use(async (req, _res, next) => {
    auth();
    if (req.method !== 'GET') {
      if (!config.ALLOWED_ORIGINS.includes(req.get('origin') ?? ''))
        throw new HttpError(403, 'ORIGIN_DENIED', 'Origin required');
      if (!req.is('application/json')) throw new HttpError(415, 'CONTENT_TYPE', 'JSON required');
    }
    await auth().limit('auth-ip:' + req.ip, 100, 60);
    next();
  });
  router.post('/login', async (req, res) => {
    const b = parse(authSchemas.login, req.body);
    const r = await auth().login(b.email, b.password, requestId(res));
    if ('challenge' in r) res.json({ challenge: r.challenge, mfaRequired: true });
    else session(res, r);
  });
  router.post('/mfa/login', async (req, res) => {
    const b = parse(authSchemas.mfa, req.body);
    session(res, await auth().loginMfa(b.challenge, b.code, requestId(res)));
  });
  router.get('/me', async (req, res) => {
    res.json(await auth().current(raw(req)));
  });
  router.get('/sessions', async (req, res) => {
    res.json({ items: await auth().listSessions(raw(req)) });
  });
  router.post('/context', async (req, res) => {
    const b = parse(authSchemas.context, req.body);
    const actor = await auth().verifySession(await secure(req), b.grantId);
    if (!actor) throw new HttpError(403, 'FORBIDDEN', 'Context unavailable');
    res.json(actor);
  });
  for (const [path, all] of [
    ['/logout', false],
    ['/logout-all', true],
  ] as const)
    router.post(path, async (req, res) => {
      parse(authSchemas.empty, req.body);
      await auth().logout(await secure(req), all, requestId(res));
      res.clearCookie(cookie, options).json({ ok: true });
    });
  router.post('/sessions/revoke', async (req, res) => {
    const b = parse(authSchemas.revoke, req.body);
    await auth().revokeSession(await secure(req), b.id, requestId(res));
    res.json({ ok: true });
  });
  for (const [path, purpose] of [
    ['/forgot-password', 'RESET'],
    ['/resend-verification', 'VERIFY'],
  ] as const)
    router.post(path, async (req, res) => {
      const b = parse(authSchemas.email, req.body);
      await auth().requestEmail(b.email, purpose, requestId(res));
      res.status(202).json({ ok: true });
    });
  router.post('/verify-email', async (req, res) => {
    const b = parse(authSchemas.token, req.body);
    await auth().verifyEmail(b.token, requestId(res));
    res.json({ ok: true });
  });
  router.post('/reset-password', async (req, res) => {
    const b = parse(authSchemas.reset, req.body);
    await auth().resetPassword(b.token, b.password, requestId(res));
    res.json({ ok: true });
  });
  router.post('/change-password', async (req, res) => {
    const b = parse(authSchemas.change, req.body);
    const t = await secure(req);
    await auth().limit('password-change:' + t, 5);
    await auth().changePassword(t, b.oldPassword, b.password, requestId(res));
    res.clearCookie(cookie, options).json({ ok: true });
  });
  router.post('/mfa/disable', async (req, res) => {
    const b = parse(reauthSchema, req.body);
    await auth().disableMfa(await secure(req), b.password, b.code, requestId(res));
    res.clearCookie(cookie, options).json({ ok: true });
  });
  router.post('/mfa/enroll', async (req, res) => {
    const b = parse(authSchemas.mfaBegin, req.body);
    const t = await secure(req);
    await auth().limit('mfa-enroll:' + t, 5);
    res.json(await auth().beginMfa(t, b.password));
  });
  router.post('/mfa/confirm', async (req, res) => {
    const b = parse(authSchemas.mfa, req.body);
    session(res, await auth().finishMfa(await secure(req), b.challenge, b.code, requestId(res)));
  });
  router.post('/invitations', async (req, res) => {
    const b = parse(authSchemas.invite, req.body);
    const result = await auth().invite(
      await secure(req),
      grant(req),
      b.tenantId,
      b.email,
      b.role,
      b.ttlMinutes,
      requestId(res),
    );
    res.status(202).json({ ok: true, ...result });
  });
  router.get('/invitations', async (req, res) => {
    const b = parse(authSchemas.invitationList, req.query);
    res.json({ items: await auth().listInvitations(raw(req), grant(req), b.limit, b.after) });
  });
  for (const [path, renew] of [
    ['/invitations/cancel', false],
    ['/invitations/reissue', true],
  ] as const)
    router.post(path, async (req, res) => {
      const b = parse(authSchemas.revoke, req.body);
      res.json(
        await auth().cancelInvitation(await secure(req), grant(req), b.id, renew, requestId(res)),
      );
    });
  router.post('/invitations/accept', async (req, res) => {
    const b = parse(authSchemas.token, req.body);
    await auth().claimExisting(await secure(req), b.token, requestId(res));
    res.json({ ok: true });
  });
  router.post('/invitations/claim', async (req, res) => {
    const b = parse(authSchemas.claim, req.body);
    await auth().claim(b.token, b.name, b.password, requestId(res));
    res.status(201).json({ ok: true });
  });
  router.post('/grants/propose', async (req, res) => {
    const p = parse(grantProposalSchema, req.body);
    res
      .status(201)
      .json(
        await new GovernanceService(auth()).propose(
          await secure(req),
          grant(req),
          p,
          requestId(res),
        ),
      );
  });
  router.post('/grants/review', async (req, res) => {
    const b = parse(grantReviewSchema, req.body);
    await new GovernanceService(auth()).review(
      await secure(req),
      grant(req),
      b.id,
      b.approve,
      b.reason,
      requestId(res),
    );
    res.json({ ok: true });
  });
  router.post('/catalog/publish', async (req, res) => {
    const b = parse(catalogPublishSchema, req.body),
      t = await secure(req),
      g = grant(req);
    const result = await auth().db.transaction(async (tx) => {
      const { actor } = await auth().requireActor(tx, t, g, 'catalog.releaseApprove');
      if (actor.role !== 'SUPER_ADMIN')
        throw new HttpError(403, 'FORBIDDEN', 'Catalog operator required');
      return tx.$queryRaw`SELECT auth_private.publish_catalog(${digest(t)},${g}::uuid,${b.version},${b.sha256}) AS records`;
    });
    res.json({ result });
  });
  router.post('/catalog/review', async (req, res) => {
    const b = parse(catalogReviewSchema, req.body),
      t = await secure(req),
      g = grant(req);
    const result = await auth().db.transaction(async (tx) => {
      const { actor } = await auth().requireActor(tx, t, g, 'catalog.reviewDecision');
      if (actor.role !== 'SUPER_ADMIN')
        throw new HttpError(403, 'FORBIDDEN', 'Catalog operator required');
      return tx.$queryRaw`SELECT auth_private.review_catalog(${digest(t)},${g}::uuid,${b.id}::uuid,${b.version}::integer,${b.state},${b.evidence},${b.reason}) AS version`;
    });
    res.json({ result });
  });
  router.post('/grants/revoke', async (req, res) => {
    const b = parse(authSchemas.revoke, req.body);
    await new LifecycleService(auth()).revokeGrant(
      await secure(req),
      grant(req),
      b.id,
      requestId(res),
    );
    res.json({ ok: true });
  });
  router.post('/memberships/state', async (req, res) => {
    const b = parse(membershipStateSchema, req.body);
    await new LifecycleService(auth()).membership(
      await secure(req),
      grant(req),
      b.userId,
      b.tenantId,
      b.status,
      requestId(res),
    );
    res.json({ ok: true });
  });
  router.post('/accounts/state', async (req, res) => {
    const b = parse(accountStateSchema, req.body);
    await new LifecycleService(auth()).account(
      await secure(req),
      grant(req),
      b.userId,
      b.disabled,
      requestId(res),
    );
    res.json({ ok: true });
  });
  router.get('/users', async (req, res) => {
    const b = parse(userSearchSchema, req.query);
    res.json({
      items: await new LifecycleService(auth()).search(raw(req), grant(req), b.q, b.limit, b.after),
    });
  });
  router.post('/reauthenticate', async (req, res) => {
    const b = parse(reauthSchema, req.body);
    session(
      res,
      await auth().reauthenticate(await secure(req), b.password, b.code, requestId(res)),
    );
  });
  router.post('/onboarding/propose', async (req, res) => {
    const b = parse(activationSchema, req.body);
    res
      .status(201)
      .json(
        await new OnboardingService(auth()).propose(
          await secure(req),
          grant(req),
          b,
          requestId(res),
        ),
      );
  });
  router.post('/onboarding/review', async (req, res) => {
    const b = parse(grantReviewSchema, req.body);
    await new OnboardingService(auth()).review(
      await secure(req),
      grant(req),
      b.id,
      b.approve,
      b.reason,
      requestId(res),
    );
    res.json({ ok: true });
  });
  router.get('/audit', async (req, res) => {
    const b = parse(auditQuerySchema, req.query);
    res.json({
      items: await new OnboardingService(auth()).audit(raw(req), grant(req), b.limit, b.before),
    });
  });
  router.get('/offerings/:id', async (req, res) => {
    if (!resources) throw new HttpError(503, 'AUTH_UNAVAILABLE', 'Academic access not configured');
    const b = parse(authSchemas.revoke, { id: req.params.id });
    res.json(await resources.offering(raw(req), grant(req), 'academic.subjectGet', b.id));
  });
  router.use(async (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof HttpError && err.status === 403 && service) {
      // Record denial without untrusted target data, cookies or request bodies.
      await service.recordDenied(requestId(res)).catch(() => {});
    }
    next(err);
  });
  return router;
}
