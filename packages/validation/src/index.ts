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
    ALLOWED_ORIGINS: z
      .string()
      .default('http://localhost:3000,http://127.0.0.1:3000')
      .transform((v) => v.split(',').map((x) => x.trim()))
      .pipe(z.array(httpOrigin).min(1)),
    LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
  })
  .superRefine((v, ctx) => {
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
