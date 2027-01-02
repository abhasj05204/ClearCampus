import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { healthSchema } from '@clearcampus/validation';
const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: '1',
  TURBO_TELEMETRY_DISABLED: '1',
  CHECKPOINT_DISABLE: '1',
};
const apiOrigin = 'http://127.0.0.1:4401',
  webOrigin = 'http://127.0.0.1:4301';
const api = spawn(process.execPath, [resolve(root, 'apps/api/dist/server.js')], {
  cwd: resolve(root, 'apps/api'),
  env: { ...env, NODE_ENV: 'development', HOST: '127.0.0.1', PORT: '4401', LOG_LEVEL: 'silent' },
  stdio: 'ignore',
});
const web = spawn(
  process.execPath,
  [require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', '4301'],
  { cwd: resolve(root, 'apps/web'), env: { ...env, CC_API_ORIGIN: apiOrigin }, stdio: 'ignore' },
);
async function wait(url, process) {
  for (let n = 0; n < 60; n++) {
    if (process.exitCode !== null) throw Error('Server exited before ready');
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (res.ok) return res;
    } catch {
      /* wait for start */
    }
    await delay(300);
  }
  throw Error('Local server readiness timed out');
}
async function stop(process) {
  if (process.exitCode !== null) return;
  const closed = once(process, 'exit');
  process.kill('SIGTERM');
  await Promise.race([closed, delay(3000)]);
  if (process.exitCode === null) process.kill('SIGKILL');
}
try {
  await wait(apiOrigin + '/api/v1/health', api);
  const page = await wait(webOrigin + '/', web);
  assert((await page.text()).includes('A connected campus.'));
  const status = await fetch(webOrigin + '/api/status');
  assert.equal(status.status, 200);
  const body = await status.json();
  const health = healthSchema.parse(body.health),
    ready = healthSchema.parse(body.readiness);
  assert.equal(health.status, 'ok');
  assert.equal(ready.database, process.env.DATABASE_URL ? 'connected' : 'unavailable');
  assert.equal(status.headers.get('cache-control'), 'no-store');
  console.log(
    'PASS: built Next.js frontend served HTML and same-origin status proxy reached real Express API; database=' +
      ready.database,
  );
} finally {
  await Promise.all([stop(api), stop(web)]);
}
