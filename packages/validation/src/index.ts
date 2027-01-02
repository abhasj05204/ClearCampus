import { z } from 'zod';
import { ROLES } from '@clearcampus/types';
const httpOrigin = z.url().refine((v) => {
  try {
    const u = new URL(v);
    return ['http:', 'https:'].includes(u.protocol) && u.origin === v && !u.username && !u.password;
  } catch {
    return false;
  }
}, 'Expected exact HTTP(S) origin');
const pgUrl = z.string().refine((v) => {
  try {
    const u = new URL(v);
    return (
      ['postgresql:', 'postgres:'].includes(u.protocol) && !!u.hostname && u.pathname.length > 1
    );
  } catch {
    return false;
  }
}, 'Expected PostgreSQL URL');
export const apiEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    HOST: z.enum(['127.0.0.1', '0.0.0.0']).default('127.0.0.1'),
    DATABASE_URL: pgUrl.optional(),
    CATALOG_DATABASE_URL: pgUrl.optional(),
    IDENTITY_DATABASE_URL: pgUrl.optional(),
    TENANT_DATABASE_URL: pgUrl.optional(),
    AUTH_MFA_KEY: z
      .string()
      .regex(/^[a-fA-F0-9]{64}$/)
      .optional(),
    AUTH_MAIL_ENDPOINT: z
      .url()
      .refine((v) => new URL(v).protocol === 'https:')
      .optional(),
    AUTH_MAIL_KEY: z.string().min(16).optional(),
    ALLOWED_ORIGINS: z
      .string()
      .default('http://localhost:3000,http://127.0.0.1:3000')
      .transform((v) => v.split(',').map((x) => x.trim()))
      .pipe(z.array(httpOrigin).min(1)),
    LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
  })
  .superRefine((v, ctx) => {
    if (v.IDENTITY_DATABASE_URL && (!v.AUTH_MFA_KEY || !v.AUTH_MAIL_ENDPOINT || !v.AUTH_MAIL_KEY))
      ctx.addIssue({
        code: 'custom',
        path: ['IDENTITY_DATABASE_URL'],
        message: 'Identity requires MFA key and mail transport',
      });
    if (v.NODE_ENV === 'production' && !v.DATABASE_URL)
      ctx.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'Required in production' });
  });
export type ApiEnv = z.infer<typeof apiEnvSchema>;
export const healthSchema = z
  .object({
    status: z.enum(['ok', 'unavailable']),
    service: z.literal('clearcampus-api'),
    apiVersion: z.literal('v1'),
    database: z.enum(['not_checked', 'connected', 'unavailable']),
    timestamp: z.iso.datetime(),
    requestId: z.uuid(),
  })
  .strict();
export const roleSchema = z.enum(ROLES);
export const emptyQuerySchema = z.object({}).strict();
export function readApiEnv(input: NodeJS.ProcessEnv): ApiEnv {
  const r = apiEnvSchema.safeParse(input);
  if (!r.success)
    throw new Error(
      'Invalid API configuration: ' + r.error.issues.map((v) => v.path.join('.')).join(', '),
    );
  return r.data;
}

const catalogBase = {
  limit: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .default(50),
  cursor: z.string().min(1).max(2048).optional(),
  q: z.string().trim().min(1).max(100).optional(),
};
const id = z.uuid().optional();
export const catalogQueries = {
  states: z.strictObject(catalogBase),
  districts: z.strictObject({ ...catalogBase, stateId: id }),
  authorities: z.strictObject({ ...catalogBase, stateId: id, districtId: id }),
  institutions: z.strictObject({ ...catalogBase, authorityId: id, stateId: id, districtId: id }),
  programs: z.strictObject({
    ...catalogBase,
    authorityId: id,
    collegeId: id,
    departmentId: id,
    specializationId: id,
    courseId: id,
    session: z.string().min(1).max(200).optional(),
  }),
  departments: z.strictObject({ ...catalogBase, collegeId: id }),
  courses: z.strictObject(catalogBase),
  specializations: z.strictObject(catalogBase),
};
export const onboardingQuery = z.strictObject({
  collegeId: z.uuid(),
  authorityId: z.uuid(),
  programId: z.uuid().optional(),
});

const authEmail = z
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
const authPassword = z.string().min(12).max(256);
const authToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const authCode = z.string().regex(/^(?:[0-9]{6}|[A-Za-z0-9_-]{43})$/);
export const authSchemas = {
  login: z.strictObject({ email: authEmail, password: z.string().min(1).max(256) }),
  email: z.strictObject({ email: authEmail }),
  token: z.strictObject({ token: authToken }),
  reset: z.strictObject({ token: authToken, password: authPassword }),
  change: z.strictObject({ oldPassword: z.string().min(1).max(256), password: authPassword }),
  mfa: z.strictObject({ challenge: authToken, code: authCode }),
  mfaBegin: z.strictObject({ password: z.string().min(1).max(256) }),
  invite: z.strictObject({
    email: authEmail,
    tenantId: z.uuid(),
    role: z.enum(['HOD', 'COORDINATOR', 'FACULTY', 'STUDENT']).default('STUDENT'),
    ttlMinutes: z.number().int().min(15).max(10080).default(1440),
  }),
  invitationList: z.strictObject({
    limit: z.coerce.number().int().min(1).max(100).default(30),
    after: z.uuid().optional(),
  }),
  claim: z.strictObject({
    token: authToken,
    name: z.string().trim().min(2).max(120),
    password: authPassword,
  }),
  revoke: z.strictObject({ id: z.uuid() }),
  context: z.strictObject({ grantId: z.uuid() }),
  empty: z.strictObject({}),
};
export const grantProposalSchema = z.strictObject({
  userId: z.uuid(),
  role: roleSchema,
  tenantId: z.uuid().nullable(),
  authorityId: z.uuid().nullable(),
  departmentId: z.uuid().nullable(),
  sectionId: z.uuid().nullable(),
  institutionCode: z.string().trim().min(1).max(120).nullable(),
  permissions: z
    .array(z.string().min(1).max(100))
    .min(1)
    .max(134)
    .refine((v) => new Set(v).size === v.length),
  reason: z.string().trim().min(10).max(500),
});
export const grantReviewSchema = z.strictObject({
  id: z.uuid(),
  approve: z.boolean(),
  reason: z.string().trim().min(10).max(500),
});
export type GrantProposal = z.infer<typeof grantProposalSchema>;
export const catalogPublishSchema = z.strictObject({
  version: z.string().min(1).max(100),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export const catalogReviewSchema = z.strictObject({
  id: z.uuid(),
  version: z.number().int().positive().max(2147483647),
  state: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED']),
  evidence: z.string().trim().min(1).max(2000),
  reason: z.string().trim().min(10).max(500),
});
export const membershipStateSchema = z.strictObject({
  userId: z.uuid(),
  tenantId: z.uuid(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'LEFT']),
});
export const accountStateSchema = z.strictObject({ userId: z.uuid(), disabled: z.boolean() });
export const userSearchSchema = z.strictObject({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  after: z.uuid().optional(),
});
export const reauthSchema = z.strictObject({
  password: z.string().min(1).max(256),
  code: z.string().regex(/^[0-9]{6}$/),
});
export const activationSchema = z.strictObject({
  action: z.enum(['ACTIVATE', 'SUSPEND', 'RESTORE']).default('ACTIVATE'),
  collegeId: z.uuid(),
  authorityId: z.uuid(),
  evidence: z.string().trim().min(20).max(2000),
  reason: z.string().trim().min(10).max(500),
});
export const auditQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: z.iso.datetime().optional(),
});
export type ActivationProposal = z.infer<typeof activationSchema>;
