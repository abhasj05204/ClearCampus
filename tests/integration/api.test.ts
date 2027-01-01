import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../apps/api/src/app.js';
import { readApiEnv, healthSchema } from '@clearcampus/validation';
let server: Server,
  origin: string,
  connected = true,
  fail = false;
beforeAll(async () => {
  const app = createApp(readApiEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }), {
    async check() {
      if (fail) throw new Error('internal DB details');
      return connected;
    },
    async close() {},
  });
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});
describe('real Express HTTP integration', () => {
  it('liveness emits valid DTO and request ID', async () => {
    const r = await fetch(origin + '/api/v1/health');
    expect(r.status).toBe(200);
    const b = healthSchema.parse(await r.json());
    expect(b.database).toBe('not_checked');
    expect(r.headers.get('x-request-id')).toBe(b.requestId);
    expect(r.headers.get('cache-control')).toBe('no-store');
  });
  it('generates request IDs at trusted boundary', async () => {
    const r = await fetch(origin + '/api/v1/health', { headers: { 'X-Request-Id': 'forged' } });
    expect(r.headers.get('x-request-id')).not.toBe('forged');
  });
  it('checks readiness with injected database probe', async () => {
    const r = await fetch(origin + '/api/v1/ready');
    expect(r.status).toBe(200);
    expect(healthSchema.parse(await r.json()).database).toBe('connected');
  });
  it('fails readiness honestly if database down', async () => {
    connected = false;
    const r = await fetch(origin + '/api/v1/ready');
    expect(r.status).toBe(503);
    expect(healthSchema.parse(await r.json()).database).toBe('unavailable');
    connected = true;
  });
  it('sanitizes unexpected database error', async () => {
    fail = true;
    const r = await fetch(origin + '/api/v1/ready');
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain('internal DB details');
    fail = false;
  });
  it('rejects surplus query arguments', async () => {
    const r = await fetch(origin + '/api/v1/health?unknown=1');
    expect(r.status).toBe(400);
    expect((await r.json()).code).toBe('INVALID_QUERY');
  });
  it('adds security headers and removes framework disclosure', async () => {
    const r = await fetch(origin + '/api/v1/health');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('x-frame-options')).toBe('SAMEORIGIN');
    expect(r.headers.get('x-powered-by')).toBeNull();
  });
  it('permits only configured origin', async () => {
    const r = await fetch(origin + '/api/v1/health', {
      headers: { Origin: 'http://localhost:3000' },
    });
    expect(r.status).toBe(200);
    expect(r.headers.get('access-control-allow-origin')).toBe('http://localhost:3000');
  });
  it('rejects untrusted origin', async () => {
    const r = await fetch(origin + '/api/v1/health', {
      headers: { Origin: 'https://example.invalid' },
    });
    expect(r.status).toBe(403);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
  });
  it('returns safe 404 even with spoofed identity headers', async () => {
    const r = await fetch(origin + '/api/v1/students', {
      headers: { 'x-user-id': 'admin', 'x-role': 'SUPER_ADMIN' },
    });
    expect(r.status).toBe(404);
    expect((await r.json()).code).toBe('NOT_FOUND');
  });
  it('rejects malformed JSON', async () => {
    const r = await fetch(origin + '/api/v1/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{nope',
    });
    expect(r.status).toBe(400);
    expect((await r.json()).code).toBe('INVALID_JSON');
  });
  it('rejects oversized JSON', async () => {
    const r = await fetch(origin + '/api/v1/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ x: 'x'.repeat(35000) }),
    });
    expect(r.status).toBe(413);
    expect((await r.json()).code).toBe('PAYLOAD_TOO_LARGE');
  });
});
