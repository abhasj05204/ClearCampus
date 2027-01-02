'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { IdentityAdministration } from './identity-administration';
type User = {
  name: string;
  email: string;
  csrf: string;
  mfaVerified: boolean;
  grants: Array<{
    id: string;
    role_code: string;
    tenant_id: string | null;
    university_id: string | null;
    permissions: string[];
  }>;
};
export function AccountSecurity({ user }: { user: User }) {
  const router = useRouter();
  const [csrf, setCsrf] = useState(user.csrf),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [secret, setSecret] = useState(''),
    [challenge, setChallenge] = useState(''),
    [codes, setCodes] = useState<string[]>([]),
    [sessions, setSessions] = useState<Array<{ id: string; created_at: string }>>([]),
    [grant, setGrant] = useState('');
  async function call(path: string, body?: Record<string, unknown>) {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/auth/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          'content-type': 'application/json',
          'x-csrf-token': csrf,
          ...(grant ? { 'x-acting-grant': grant } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message ?? 'Action failed');
      return j;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Action failed');
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function enroll(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const j = await call(
      challenge ? 'mfa/confirm' : 'mfa/enroll',
      challenge ? { challenge, code: form.get('code') } : { password: form.get('password') },
    );
    if (j?.secret) {
      setSecret(j.secret);
      setChallenge(j.challenge);
    }
    if (j?.recoveryCodes) {
      setCodes(j.recoveryCodes);
      setCsrf(j.csrf);
      setSecret('');
      setChallenge('');
    }
  }
  async function credentials(e: FormEvent<HTMLFormElement>, path: string) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const j = await call(
      path,
      path === 'change-password'
        ? { oldPassword: form.get('oldPassword'), password: form.get('password') }
        : { password: form.get('password'), code: form.get('code') },
    );
    if (!j) return;
    if (path === 'reauthenticate') {
      setCsrf(j.csrf);
      setMessage('Identity verified for sensitive operations.');
    } else router.push('/auth/login');
  }
  const selected = user.grants.find((g) => g.id === grant);
  const button = 'rounded-xl px-4 py-2 bg-primary text-primary-foreground disabled:opacity-50';
  const input = 'w-full border border-border rounded-xl p-3 bg-background';
  return (
    <main className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <header className="flex justify-between gap-4">
          <div>
            <p className="text-primary font-bold">ClearCampus</p>
            <h1 className="text-3xl font-semibold mt-2">Account security</h1>
            <p className="text-muted-foreground">
              {user.name} · {user.email}
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <button
              className={button}
              onClick={() => document.documentElement.classList.toggle('dark')}
            >
              Toggle theme
            </button>
            <button
              className={button}
              disabled={busy}
              onClick={async () => {
                if (await call('logout', {})) router.push('/auth/login');
              }}
            >
              Sign out
            </button>
          </div>
        </header>
        <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold text-xl">Institution and role</h2>
          <select
            aria-label="Authorized institutional context"
            className={input}
            value={grant}
            onChange={(e) => setGrant(e.target.value)}
          >
            <option value="">Select authorized context</option>
            {user.grants.map((g) => (
              <option key={g.id} value={g.id}>
                {g.role_code.replaceAll('_', ' ')} — {g.tenant_id ?? g.university_id ?? 'Platform'}
              </option>
            ))}
          </select>
          <button
            className={button}
            disabled={!grant || busy}
            onClick={async () => {
              if (await call('context', { grantId: grant }))
                setMessage('Authorized context verified.');
            }}
          >
            Verify context
          </button>
          {!user.grants.length && (
            <p>No active institutional grants. Contact your administrator.</p>
          )}
        </section>
        <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h2 className="font-semibold text-xl">Multi-factor authentication</h2>
          {!user.mfaVerified && !codes.length && (
            <form className="space-y-3" onSubmit={enroll}>
              {secret && (
                <p className="break-all">
                  Enter this key in your authenticator: <strong>{secret}</strong>
                </p>
              )}
              <label>
                {challenge ? 'Authenticator code' : 'Confirm password'}
                <input
                  className={input}
                  name={challenge ? 'code' : 'password'}
                  type={challenge ? 'text' : 'password'}
                  required
                />
              </label>
              <button className={button} disabled={busy}>
                {challenge ? 'Confirm MFA' : 'Set up MFA'}
              </button>
            </form>
          )}
          {user.mfaVerified && <p>Multi-factor authentication verified.</p>}
          {codes.length > 0 && (
            <div>
              <p>Save these recovery codes securely. They are shown once.</p>
              <ul className="font-mono text-sm break-all">
                {codes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <button
                className={button}
                onClick={() => {
                  setCodes([]);
                  window.location.reload();
                }}
              >
                Done
              </button>
            </div>
          )}
        </section>
        <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h2 className="font-semibold text-xl">Active sessions</h2>
          <div className="flex gap-3">
            <button
              className={button}
              disabled={busy}
              onClick={async () => {
                const j = await call('sessions');
                if (j) setSessions(j.items);
              }}
            >
              Load sessions
            </button>
            <button
              className={button}
              disabled={busy}
              onClick={async () => {
                if (await call('logout-all', {})) router.push('/auth/login');
              }}
            >
              Sign out everywhere
            </button>
          </div>
          {sessions.map((s) => (
            <div key={s.id} className="flex justify-between border-t border-border pt-2">
              <span>{new Date(s.created_at).toLocaleString()}</span>
              <button
                disabled={busy}
                onClick={async () => {
                  if (await call('sessions/revoke', { id: s.id }))
                    setSessions((v) => v.filter((x) => x.id !== s.id));
                }}
              >
                Revoke
              </button>
            </div>
          ))}
        </section>
        <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold text-xl">Password and sensitive actions</h2>
          <form className="space-y-2" onSubmit={(e) => credentials(e, 'change-password')}>
            <label>
              Current password
              <input
                className={input}
                type="password"
                name="oldPassword"
                autoComplete="current-password"
                required
              />
            </label>
            <label>
              New password
              <input
                className={input}
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
            <button className={button} disabled={busy}>
              Change password and sign out
            </button>
          </form>
          {user.mfaVerified && (
            <form
              className="space-y-2"
              onSubmit={(e) =>
                credentials(
                  e,
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'disable'
                    ? 'mfa/disable'
                    : 'reauthenticate',
                )
              }
            >
              <label>
                Confirm password
                <input
                  className={input}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                Fresh authenticator code
                <input
                  className={input}
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button className={button} disabled={busy}>
                  Reauthenticate
                </button>
                {!user.grants.some((g) =>
                  [
                    'SUPER_ADMIN',
                    'UNIVERSITY_ADMIN',
                    'COLLEGE_ADMIN',
                    'HOD',
                    'COORDINATOR',
                  ].includes(g.role_code),
                ) && (
                  <button className={button} value="disable" disabled={busy}>
                    Disable MFA and sign out
                  </button>
                )}
              </div>
            </form>
          )}
          <form
            className="space-y-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (await call('invitations/accept', { token: f.get('token') }))
                setMessage(
                  'Invitation accepted. Institutional permissions still require approval.',
                );
            }}
          >
            <label>
              Existing-account invitation token
              <input className={input} name="token" maxLength={43} required />
            </label>
            <button className={button} disabled={busy}>
              Accept invitation
            </button>
          </form>
        </section>
        {selected && (
          <IdentityAdministration
            key={selected.id}
            grant={selected}
            call={call}
            busy={busy}
            notice={setMessage}
          />
        )}
        <p role="status" className="text-muted-foreground">
          {message}
        </p>
      </div>
    </main>
  );
}
