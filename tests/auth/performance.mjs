// Disposable synthetic workload; never record passwords, tokens, addresses, IDs or query literals.
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { passwordHash, passwordMatches, digest } from '../../apps/api/dist/security/crypto.js';

const describe = (values) => {
  const sorted = values.slice().sort((a, b) => a - b);
  return {
    samples: sorted.length,
    p50Ms: +sorted[Math.floor((sorted.length - 1) * 0.5)].toFixed(2),
    p95Ms: +sorted[Math.floor((sorted.length - 1) * 0.95)].toFixed(2),
    maxMs: +sorted.at(-1).toFixed(2),
  };
};
export async function validatePerformance(owner, service, requestTimings, credentials) {
  const measures = {};
  for (const [name, values] of Object.entries(requestTimings))
    if (values.length) measures[name] = describe(values);
  const password = randomBytes(24).toString('base64url');
  const rssBefore = process.memoryUsage().rss;
  const hashTimes = [];
  for (let i = 0; i < 5; i++) {
    const t = performance.now();
    const hash = await passwordHash(password);
    assert(await passwordMatches(password, hash));
    hashTimes.push(performance.now() - t);
  }
  measures.hashAndVerify = describe(hashTimes);
  measures.rssDeltaBytes = process.memoryUsage().rss - rssBefore;
  // Five concurrent independent login attempts against a synthetic identity.
  const concurrent = await Promise.all(
    Array.from({ length: 5 }, async () => {
      const t = performance.now();
      const r = await service.login(
        credentials.email,
        credentials.password,
        'synthetic-load-' + randomBytes(8).toString('hex'),
      );
      assert(r.raw || r.challenge);
      return performance.now() - t;
    }),
  );
  measures.concurrentLogins = describe(concurrent);
  const plans = {};
  for (const [name, sql, param] of [
    [
      'sessionLookup',
      'EXPLAIN (FORMAT JSON) SELECT id FROM sessions WHERE token_hash=$1',
      digest(randomBytes(32).toString('base64url')),
    ],
    [
      'grantLookup',
      'EXPLAIN (FORMAT JSON) SELECT id FROM role_grants WHERE user_id=$1 AND revoked_at IS NULL',
      credentials.id,
    ],
    [
      'auditLookup',
      'EXPLAIN (FORMAT JSON) SELECT id FROM auth_private.security_events ORDER BY occurred_at DESC,id DESC LIMIT 30',
      null,
    ],
  ]) {
    const { rows } = await owner.query(sql, param === null ? [] : [param]);
    const walk = (n) => ({
      node: n['Node Type'],
      ...(n['Index Name'] ? { index: n['Index Name'] } : {}),
      ...(n.Plans ? { children: n.Plans.map(walk) } : {}),
    });
    plans[name] = walk(rows[0]['QUERY PLAN'][0].Plan);
  }
  console.log(
    'F07_PERFORMANCE_SYNTHETIC',
    JSON.stringify({
      measurements: measures,
      plans,
      limitations:
        'Disposable PostgreSQL, synthetic workload; RSS delta is not peak memory; small tables may favor sequential scans; no production guarantee.',
    }),
  );
  // No private account data or session tokens are printed.
}
