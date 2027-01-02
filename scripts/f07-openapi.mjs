import { z } from 'zod';
import * as v from '@clearcampus/validation';
import { writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const s = v.authSchemas;
const uuid = z.uuid(),
  date = z.iso.datetime(),
  token = z.string(),
  ok = z.object({ ok: z.literal(true) }),
  id = z.object({ id: uuid }),
  received = ok.extend({ id: uuid }),
  session = z.object({ csrf: token, recoveryCodes: z.array(token).optional() }),
  challenge = z.object({ challenge: token, mfaRequired: z.literal(true) });
const grant = z.object({
  id: uuid,
  role_code: v.roleSchema,
  tenant_id: uuid.nullable(),
  university_id: uuid.nullable(),
  department_id: uuid.nullable(),
  section_id: uuid.nullable(),
  permissions: z.array(z.string()),
  expires_at: date.nullable(),
});
const scope = z.object({
  tenantId: uuid.optional(),
  authorityId: uuid.optional(),
  departmentId: uuid.optional(),
  sectionId: uuid.optional(),
});
const current = z.object({
  id: uuid,
  email: z.email(),
  name: z.string(),
  csrf: token,
  mfaVerified: z.boolean(),
  grants: z.array(grant),
});
const items = (r) => z.object({ items: z.array(r) });
const op = (method, path, input, result, auth = 'session', status = 200, permission) => ({
  method,
  path,
  input,
  result,
  auth,
  status,
  permission,
});
const routes = [
  op('post', 'login', s.login, z.union([session, challenge]), 'public'),
  op('post', 'mfa/login', s.mfa, session, 'public'),
  op('get', 'me', null, current),
  op(
    'post',
    'context',
    s.context,
    z.object({
      userId: uuid,
      grantId: uuid,
      role: v.roleSchema,
      scope,
      permissions: z.array(z.string()),
      expiresAt: z.number(),
    }),
  ),
  op(
    'get',
    'sessions',
    null,
    items(z.object({ id: uuid, created_at: date, expires_at: date, mfa_at: date.nullable() })),
  ),
  op('post', 'sessions/revoke', s.revoke, ok),
  op('post', 'logout', s.empty, ok),
  op('post', 'logout-all', s.empty, ok),
  op('post', 'forgot-password', s.email, ok, 'public', 202),
  op('post', 'resend-verification', s.email, ok, 'public', 202),
  op('post', 'verify-email', s.token, ok, 'public'),
  op('post', 'reset-password', s.reset, ok, 'public'),
  op('post', 'change-password', s.change, ok),
  op('post', 'mfa/enroll', s.mfaBegin, z.object({ secret: token, challenge: token })),
  op('post', 'mfa/confirm', s.mfa, session),
  op('post', 'mfa/disable', v.reauthSchema, ok),
  op('post', 'reauthenticate', v.reauthSchema, session),
  op('post', 'invitations', s.invite, received, 'grant', 202, 'identity.grant'),
  op(
    'get',
    'invitations',
    s.invitationList,
    items(
      z.object({
        id: uuid,
        email: z.email(),
        requested_role: v.roleSchema,
        expires_at: date,
        claimed_at: date.nullable(),
        revoked_at: date.nullable(),
      }),
    ),
    'grant',
    200,
    'identity.grant',
  ),
  op('post', 'invitations/cancel', s.revoke, ok, 'grant', 200, 'identity.grant'),
  op('post', 'invitations/reissue', s.revoke, received, 'grant', 200, 'identity.grant'),
  op('post', 'invitations/accept', s.token, ok),
  op('post', 'invitations/claim', s.claim, ok, 'public', 201),
  op('post', 'grants/propose', v.grantProposalSchema, id, 'grant', 201, 'identity.grant'),
  op('post', 'grants/review', v.grantReviewSchema, ok, 'grant', 200, 'identity.grantApprove'),
  op('post', 'grants/revoke', s.revoke, ok, 'grant', 200, 'identity.grantRevoke'),
  op('post', 'memberships/state', v.membershipStateSchema, ok, 'grant', 200, 'membership.state'),
  op('post', 'accounts/state', v.accountStateSchema, ok, 'grant', 200, 'identity.grantRevoke'),
  op(
    'get',
    'users',
    v.userSearchSchema,
    items(z.object({ id: uuid, display_name: z.string(), status: z.string() })),
    'grant',
    200,
    'membership.list',
  ),
  op(
    'post',
    'catalog/review',
    v.catalogReviewSchema,
    z.object({ result: z.array(z.object({ version: z.number().int() })) }),
    'grant',
    200,
    'catalog.reviewDecision',
  ),
  op(
    'post',
    'catalog/publish',
    v.catalogPublishSchema,
    z.object({ result: z.array(z.object({ records: z.number().int() })) }),
    'grant',
    200,
    'catalog.releaseApprove',
  ),
  op('post', 'onboarding/propose', v.activationSchema, id, 'grant', 201, 'tenant.activate'),
  op('post', 'onboarding/review', v.grantReviewSchema, ok, 'grant', 200, 'tenant.activate'),
  op(
    'get',
    'audit',
    v.auditQuerySchema,
    items(
      z.object({
        id: uuid,
        actor_id: uuid.nullable(),
        action: z.string(),
        outcome: z.string(),
        occurred_at: date,
        target_ref: z.string().nullable(),
        tenant_id: uuid.nullable(),
        request_id: z.string().optional(),
        acting_grant_id: uuid.nullable().optional(),
      }),
    ),
    'grant',
    200,
    'audit.platform OR audit.scoped',
  ),
  op(
    'get',
    'offerings/{id}',
    null,
    z.object({ id: uuid, sectionId: uuid }),
    'grant',
    200,
    'academic.subjectGet',
  ),
];
const schema = (x) => {
  const result = z.toJSONSchema(x, { io: 'input' });
  delete result.$schema;
  return result;
};
const json = (x) => ({ 'application/json': { schema: schema(x) } });
const error = z.object({ code: z.string(), message: z.string(), requestId: z.string() });
const paths = {};
for (const r of routes) {
  const path = '/api/v1/auth/' + r.path;
  const operation = {
    operationId: r.method + '_' + r.path.replaceAll(/[^a-z0-9]/g, '_'),
    summary: r.path,
    security:
      r.auth === 'public'
        ? []
        : [
            {
              SessionCookie: [],
              ...(r.method === 'post' ? { CsrfToken: [] } : {}),
              ...(r.auth === 'grant' ? { ActingGrant: [] } : {}),
            },
          ],
    responses: {
      [r.status]: { description: 'Success', content: json(r.result) },
      ...Object.fromEntries(
        [400, 401, 403, 404, 409, 413, 415, 429, 500, 503].map((n) => [
          n,
          { $ref: '#/components/responses/SafeError' },
        ]),
      ),
    },
  };
  if (r.permission) operation['x-permission'] = r.permission;
  if (r.method === 'post') operation.requestBody = { required: true, content: json(r.input) };
  if (r.method === 'get' && r.input) {
    const q = schema(r.input);
    operation.parameters = Object.entries(q.properties ?? {}).map(([name, property]) => ({
      name,
      in: 'query',
      required: (q.required ?? []).includes(name),
      schema: property,
    }));
  }
  if (r.path.includes('{id}'))
    operation.parameters = [{ name: 'id', in: 'path', required: true, schema: schema(uuid) }];
  if (r.method === 'post') operation['x-origin-required'] = true;
  (paths[path] ??= {})[r.method] = operation;
}
const source = readFileSync('apps/api/src/security/routes.ts', 'utf8');
for (const m of source.matchAll(/router\.(get|post)\('([^']+)'/g))
  assert(
    paths['/api/v1/auth' + m[2].replace(':id', '{id}')]?.[m[1]],
    'Undocumented route: ' + m[2],
  );
assert.equal(routes.length, new Set(routes.map((r) => r.method + r.path)).size);
const doc = {
  openapi: '3.1.0',
  info: {
    title: 'ClearCampus F07 implemented authentication API delta',
    version: '1.0.0',
    description:
      'Executable F07 contracts; F03 frozen 143-operation architecture remains the future module baseline. Only implemented authentication/security endpoints are represented.',
  },
  paths,
  components: {
    responses: {
      SafeError: {
        description: 'Request rejected or unavailable; no sensitive data returned',
        content: json(error),
      },
    },
    securitySchemes: {
      SessionCookie: { type: 'apiKey', in: 'cookie', name: '__Host-cc_session' },
      CsrfToken: { type: 'apiKey', in: 'header', name: 'X-CSRF-Token' },
      ActingGrant: { type: 'apiKey', in: 'header', name: 'X-Acting-Grant' },
    },
  },
};
const output = JSON.stringify(doc, null, 2) + '\n';
const file = 'docs/f07/openapi.json';
if (process.argv.includes('--check'))
  assert.equal(readFileSync(file, 'utf8'), output, 'F07 OpenAPI generated artifact drift');
else writeFileSync(file, output);
console.log('F07_OPENAPI_CONTRACT_PASS', routes.length, 'operations');
