import { describe, it, expect, vi } from 'vitest';
import { ROLES, type VerifiedActor } from '@clearcampus/types';
import { apiEnvSchema, readApiEnv, healthSchema, roleSchema } from '@clearcampus/validation';
import { createDatabaseProbe } from '@clearcampus/database';
import { authorizeResource, verifyActor } from '../../apps/api/src/auth.js';

describe('shared contracts', () => {
  it('preserves all seven approved roles', () => {
    expect(ROLES).toHaveLength(7);
    for (const role of ROLES) expect(roleSchema.safeParse(role).success).toBe(true);
    expect(roleSchema.safeParse('OWNER').success).toBe(false);
  });
  it('accepts local configuration', () => {
    const env = readApiEnv({ NODE_ENV: 'development' });
    expect(env.PORT).toBe(4000);
    expect(env.ALLOWED_ORIGINS).toHaveLength(2);
  });
  it('requires database in production', () =>
    expect(apiEnvSchema.safeParse({ NODE_ENV: 'production' }).success).toBe(false));
  it.each([
    '*',
    'https://example.com/path',
    'https://user:secret@example.com',
    'file:///tmp',
    'null',
  ])('denies invalid origins %s', (origin) =>
    expect(apiEnvSchema.safeParse({ ALLOWED_ORIGINS: origin }).success).toBe(false),
  );
  it('rejects bad port and DB URL without disclosing supplied values', () => {
    expect(() => readApiEnv({ PORT: 'not-a-number', DATABASE_URL: 'secret-value' })).toThrow(
      'Invalid API configuration: PORT, DATABASE_URL',
    );
  });
  it('rejects malformed health DTO', () =>
    expect(
      healthSchema.safeParse({
        status: 'ok',
        service: 'clearcampus-api',
        apiVersion: 'v1',
        database: 'connected',
        timestamp: 'bad',
        requestId: 'bad',
      }).success,
    ).toBe(false));
  it('returns false with no database configured', async () => {
    const db = createDatabaseProbe();
    expect(await db.check()).toBe(false);
    await db.close();
  });
});
describe('fail-closed authentication and authorization interfaces', () => {
  const actor: VerifiedActor = {
    userId: 'u',
    grantId: 'g',
    role: 'FACULTY',
    scope: { tenantId: 'tenant-a' },
    permissions: ['read'],
    expiresAt: Date.now() + 60_000,
  };
  const resource = { kind: 'subject', id: 'test', scope: { tenantId: 'tenant-a' } };
  it('does not allow caller-supplied session without verifier', async () =>
    expect(verifyActor(undefined, 'fake', 'g')).rejects.toMatchObject({ status: 401 }));
  it('denies mismatched grant', async () =>
    expect(
      verifyActor({ verifySession: async () => actor }, 'token', 'other'),
    ).rejects.toMatchObject({ status: 401 }));
  it('denies expired grant', async () =>
    expect(
      verifyActor({ verifySession: async () => ({ ...actor, expiresAt: 0 }) }, 'token', 'g'),
    ).rejects.toMatchObject({ status: 401 }));
  it('accepts only verified matching active grant', async () =>
    expect(verifyActor({ verifySession: async () => actor }, 'token', 'g')).resolves.toEqual(
      actor,
    ));
  it('denies missing resource authorization adapter', async () =>
    expect(authorizeResource(undefined, actor, 'read', resource)).rejects.toMatchObject({
      status: 403,
    }));
  it('denies absent explicit permission', async () => {
    const permits = vi.fn(async () => true);
    await expect(authorizeResource({ permits }, actor, 'write', resource)).rejects.toMatchObject({
      status: 403,
    });
    expect(permits).not.toHaveBeenCalled();
  });
  it('denies an explicit scope rejection', async () =>
    expect(
      authorizeResource({ permits: async () => false }, actor, 'read', {
        ...resource,
        scope: { tenantId: 'tenant-b' },
      }),
    ).rejects.toMatchObject({ status: 403 }));
  it('defers verified permission + resource scope to policy', async () =>
    expect(
      authorizeResource({ permits: async () => true }, actor, 'read', resource),
    ).resolves.toBeUndefined());
});
