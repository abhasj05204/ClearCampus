'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
const titles: Record<string, string> = {
  login: 'Welcome back',
  invite: 'Accept your invitation',
  verify: 'Verify your email',
  resend: 'Request verification',
  forgot: 'Recover your account',
  reset: 'Set a new password',
};
export function AuthForm({ flow }: { flow: string }) {
  const router = useRouter();
  const [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [challenge, setChallenge] = useState('');
  const tokenField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!['invite', 'verify', 'reset'].includes(flow)) return;
    const supplied = new URLSearchParams(window.location.hash.slice(1)).get('token');
    if (supplied && /^[A-Za-z0-9_-]{43}$/.test(supplied) && tokenField.current) {
      tokenField.current.value = supplied;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [flow]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    let path = '',
      body: Record<string, unknown> = {};
    if (challenge) {
      path = 'mfa/login';
      body = { challenge, code: fields.code };
    } else
      switch (flow) {
        case 'login':
          path = 'login';
          body = { email: fields.email, password: fields.password };
          break;
        case 'invite':
          path = 'invitations/claim';
          body = { name: fields.name, token: fields.token, password: fields.password };
          break;
        case 'verify':
          path = 'verify-email';
          body = { token: fields.token };
          break;
        case 'resend':
          path = 'resend-verification';
          body = { email: fields.email };
          break;
        case 'forgot':
          path = 'forgot-password';
          body = { email: fields.email };
          break;
        case 'reset':
          path = 'reset-password';
          body = { token: fields.token, password: fields.password };
          break;
      }
    try {
      const r = await fetch('/api/auth/' + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) {
        if (challenge) setChallenge('');
        throw new Error(j.message ?? 'Unable to continue');
      }
      if (j.mfaRequired) setChallenge(j.challenge);
      else if (flow === 'login') router.push('/account');
      else
        setMessage(
          flow === 'forgot' || flow === 'resend'
            ? 'If eligible, check your inbox for the next step.'
            : 'Completed. You may now sign in.',
        );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to continue');
    } finally {
      setBusy(false);
    }
  }
  const field = 'w-full rounded-xl border border-border bg-background p-3 text-foreground';
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-5">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card shadow-xl p-7 sm:p-10">
        <header className="flex justify-between items-center">
          <Link href="/" className="font-bold text-primary text-xl">
            ClearCampus
          </Link>
          <button
            className="text-sm border border-border rounded-lg px-3 py-2"
            onClick={() => document.documentElement.classList.toggle('dark')}
          >
            Toggle theme
          </button>
        </header>
        <h1 className="text-3xl font-semibold tracking-tight mt-8">
          {challenge ? 'Verify your identity' : titles[flow]}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          {challenge
            ? 'Use your authenticator or a single-use recovery code.'
            : 'Secure access to your academic workspace.'}
        </p>
        <form className="mt-7 space-y-4" onSubmit={submit}>
          {challenge ? (
            <label className="block">
              Authentication code
              <input
                className={field}
                name="code"
                autoComplete="one-time-code"
                required
                maxLength={43}
              />
            </label>
          ) : (
            <>
              {['login', 'forgot', 'resend'].includes(flow) && (
                <label className="block">
                  Email
                  <input
                    className={field}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
              )}
              {flow === 'invite' && (
                <label className="block">
                  Full name
                  <input className={field} name="name" autoComplete="name" required />
                </label>
              )}
              {['invite', 'verify', 'reset'].includes(flow) && (
                <label className="block">
                  Email token
                  <input
                    className={field}
                    name="token"
                    ref={tokenField}
                    required
                    autoComplete="off"
                    maxLength={43}
                  />
                </label>
              )}
              {['login', 'invite', 'reset'].includes(flow) && (
                <label className="block">
                  Password
                  <div className="flex gap-2">
                    <input
                      className={field}
                      name="password"
                      aria-label="Password"
                      type={visible ? 'text' : 'password'}
                      minLength={flow === 'login' ? 1 : 12}
                      autoComplete={flow === 'login' ? 'current-password' : 'new-password'}
                      required
                    />
                    <button
                      type="button"
                      className="border border-border rounded-xl px-3"
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {flow !== 'login' && (
                    <span className="text-xs text-muted-foreground">
                      Choose at least 12 characters.
                    </span>
                  )}
                </label>
              )}
            </>
          )}
          <button
            className="w-full rounded-xl bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-50"
            disabled={busy}
          >
            {busy ? 'Please wait…' : 'Continue'}
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        </form>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm mt-4 text-primary">
          <Link href="/auth/login">Sign in</Link>
          <Link href="/auth/forgot">Forgot password?</Link>
          <Link href="/auth/invite">Accept invitation</Link>
          <Link href="/auth/reset">Reset password</Link>
          <Link href="/auth/verify">Verify email</Link>
          <Link href="/auth/resend">Resend verification</Link>
        </nav>
      </section>
    </main>
  );
}
