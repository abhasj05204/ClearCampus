import assert from 'node:assert/strict';
import { createDatabaseProbe } from '@clearcampus/database';
import { readApiEnv } from '@clearcampus/validation';
const env = readApiEnv(process.env);
assert(env.DATABASE_URL, 'DATABASE_URL must be configured for real PostgreSQL smoke test');
const db = createDatabaseProbe(env.DATABASE_URL);
try {
  assert.equal(await db.check(), true, 'Prisma SELECT 1 failed');
  console.log('PASS: real PostgreSQL TCP connection and Prisma SELECT 1');
} finally {
  await db.close();
}
