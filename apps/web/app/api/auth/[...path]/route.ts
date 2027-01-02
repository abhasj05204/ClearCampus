import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
const read = new Set(['me', 'sessions', 'invitations', 'users', 'audit']);
const write = new Set([
  'login',
  'logout',
  'logout-all',
  'context',
  'sessions/revoke',
  'forgot-password',
  'resend-verification',
  'verify-email',
  'reset-password',
  'change-password',
  'mfa/login',
  'mfa/enroll',
  'mfa/confirm',
  'mfa/disable',
  'invitations',
  'invitations/claim',
  'invitations/accept',
  'invitations/cancel',
  'invitations/reissue',
  'grants/propose',
  'grants/review',
  'grants/revoke',
  'memberships/state',
  'accounts/state',
  'onboarding/propose',
  'onboarding/review',
  'catalog/publish',
  'catalog/review',
  'reauthenticate',
]);
async function forward(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join('/');
  if (!(req.method === 'GET' ? read : write).has(path))
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  try {
    const url = new URL(
      '/api/v1/auth/' + path,
      process.env.CC_API_ORIGIN ?? 'http://127.0.0.1:4000',
    );
    if (req.method === 'GET') url.search = new URL(req.url).search;
    const headers = new Headers();
    for (const key of ['origin', 'cookie', 'content-type', 'x-csrf-token', 'x-acting-grant']) {
      const v = req.headers.get(key);
      if (v) headers.set(key, v);
    }
    const body = req.method === 'POST' ? await req.text() : undefined;
    if (body && Buffer.byteLength(body) > 32768)
      return NextResponse.json({ message: 'Payload too large' }, { status: 413 });
    const r = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    const out = new NextResponse(await r.text(), {
      status: r.status,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
    for (const c of r.headers.getSetCookie()) out.headers.append('set-cookie', c);
    return out;
  } catch {
    return NextResponse.json({ message: 'Authentication service unavailable' }, { status: 503 });
  }
}
export const GET = forward;
export const POST = forward;
