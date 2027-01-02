import { notFound } from 'next/navigation';
import { AuthForm } from '../../../components/auth-form';
export default async function Page({ params }: { params: Promise<{ flow: string }> }) {
  const { flow } = await params;
  if (!['login', 'invite', 'verify', 'resend', 'forgot', 'reset'].includes(flow)) notFound();
  return <AuthForm flow={flow} />;
}
