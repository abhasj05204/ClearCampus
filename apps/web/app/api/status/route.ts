import { healthSchema } from '@clearcampus/validation';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
async function probe(path: 'health' | 'ready') {
  try {
    const origin = process.env.CC_API_ORIGIN ?? 'http://127.0.0.1:4000';
    const url = new URL('/api/v1/' + path, origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
    });
    const parsed = healthSchema.safeParse(await res.json());
    if (!parsed.success || res.ok !== (parsed.data.status === 'ok')) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
export async function GET() {
  const [health, readiness] = await Promise.all([probe('health'), probe('ready')]);
  return NextResponse.json({ health, readiness }, { headers: { 'Cache-Control': 'no-store' } });
}
