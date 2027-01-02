import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AccountSecurity } from '../../components/account-security';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const jar = await cookies();
  const cookie = jar.get('__Host-cc_session') ?? jar.get('cc_session');
  if (!cookie) redirect('/auth/login');
  const response = await fetch(
    new URL('/api/v1/auth/me', process.env.CC_API_ORIGIN ?? 'http://127.0.0.1:4000'),
    {
      headers: { cookie: cookie.name + '=' + cookie.value },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    },
  ).catch(() => null);
  if (!response?.ok) redirect('/auth/login');
  return <AccountSecurity user={await response.json()} />;
}
