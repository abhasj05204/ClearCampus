'use client';
import { useState, type FormEvent } from 'react';
type Grant = {
  id: string;
  role_code: string;
  tenant_id: string | null;
  university_id: string | null;
  permissions: string[];
};
type Item = {
  id: string;
  email?: string;
  display_name?: string;
  requested_role?: string;
  status?: string;
  expires_at?: string;
  claimed_at?: string;
  revoked_at?: string;
};
type Call = (
  path: string,
  body?: Record<string, unknown>,
) => Promise<{ items?: Item[]; id?: string; ok?: boolean } | null>;
export function IdentityAdministration({
  grant,
  call,
  busy,
  notice,
}: {
  grant: Grant;
  call: Call;
  busy: boolean;
  notice: (s: string) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [kind, setKind] = useState('');
  const allowed = (p: string) => grant.permissions.includes(p);
  const college = grant.role_code === 'COLLEGE_ADMIN';
  const input = 'w-full border border-border rounded-xl p-3 bg-background';
  const button = 'rounded-xl px-4 py-2 bg-primary text-primary-foreground disabled:opacity-50';
  async function submit(
    e: FormEvent<HTMLFormElement>,
    path: string,
    make: (f: FormData) => Record<string, unknown>,
  ) {
    e.preventDefault();
    const r = await call(path, make(new FormData(e.currentTarget)));
    if (r) notice(r.id ? 'Request recorded: ' + r.id : 'Action completed.');
  }
  const get = (f: FormData, name: string) => String(f.get(name) ?? '').trim();
  const nullable = (f: FormData, name: string) => get(f, name) || null;
  const field = (name: string, label: string, required = true) => (
    <label className="block">
      {label}
      <input className={input} name={name} required={required} />
    </label>
  );
  const reason = () => (
    <label className="block">
      Reason
      <input className={input} name="reason" minLength={10} maxLength={500} required />
    </label>
  );
  if (!grant.permissions.length) return null;
  return (
    <section className="bg-card border border-border rounded-2xl p-5 space-y-5">
      <h2 className="text-xl font-semibold">Institutional administration</h2>
      {college && allowed('identity.grant') && (
        <>
          <form
            className="space-y-2"
            onSubmit={(e) =>
              submit(e, 'invitations', (f) => ({
                email: get(f, 'email'),
                role: get(f, 'role'),
                tenantId: grant.tenant_id,
                ttlMinutes: Number(get(f, 'ttl')),
              }))
            }
          >
            <h3 className="font-semibold">Invite a member</h3>
            <label>
              Email
              <input className={input} name="email" type="email" required />
            </label>
            <label>
              Intended role
              <select className={input} name="role">
                {['STUDENT', 'FACULTY', 'COORDINATOR', 'HOD'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Expires in minutes
              <input
                className={input}
                name="ttl"
                type="number"
                min={15}
                max={10080}
                defaultValue={1440}
              />
            </label>
            <button className={button} disabled={busy}>
              Send invitation
            </button>
          </form>
          <button
            className={button}
            disabled={busy}
            onClick={async () => {
              const r = await call('invitations?limit=50');
              if (r) {
                setKind('invitations');
                setItems(r.items ?? []);
              }
            }}
          >
            List invitations
          </button>
        </>
      )}
      {college && allowed('membership.list') && (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const q = get(new FormData(e.currentTarget), 'q');
            const r = await call('users?q=' + encodeURIComponent(q));
            if (r) {
              setKind('users');
              setItems(r.items ?? []);
            }
          }}
        >
          <label>
            Search institutional members
            <input className={input} name="q" minLength={2} required />
          </label>
          <button className={button} disabled={busy}>
            Search
          </button>
        </form>
      )}
      {kind && (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="border border-border rounded-xl p-3 break-all">
              <p>
                {i.email ?? i.display_name} · {i.requested_role ?? i.status}
              </p>
              <p className="text-xs">{i.id}</p>
              {kind === 'invitations' && (
                <>
                  <p>
                    {i.claimed_at
                      ? 'Accepted'
                      : i.revoked_at
                        ? 'Cancelled'
                        : i.expires_at && new Date(i.expires_at) < new Date()
                          ? 'Expired'
                          : 'Pending'}
                  </p>
                  {!i.claimed_at && !i.revoked_at && (
                    <div className="flex gap-2">
                      {['cancel', 'reissue'].map((action) => (
                        <button
                          key={action}
                          className={button}
                          disabled={busy}
                          onClick={async () => {
                            if (await call('invitations/' + action, { id: i.id })) {
                              setItems((v) => v.filter((x) => x.id !== i.id));
                              notice(
                                'Invitation ' + action + ' completed. Reload list to refresh.',
                              );
                            }
                          }}
                        >
                          {action}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {allowed('identity.grant') && (
        <form
          className="space-y-2"
          onSubmit={(e) =>
            submit(e, 'grants/propose', (f) => ({
              userId: get(f, 'userId'),
              role: get(f, 'role'),
              tenantId: college ? grant.tenant_id : nullable(f, 'tenantId'),
              authorityId: nullable(f, 'authorityId'),
              departmentId: nullable(f, 'departmentId'),
              sectionId: nullable(f, 'sectionId'),
              institutionCode: nullable(f, 'institutionCode'),
              permissions: get(f, 'permissions')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              reason: get(f, 'reason'),
            }))
          }
        >
          <h3 className="font-semibold">Propose role and permissions</h3>
          {field('userId', 'Verified user ID')}
          <label>
            Role
            <select className={input} name="role">
              {(college
                ? ['HOD', 'COORDINATOR', 'FACULTY', 'STUDENT']
                : grant.role_code === 'UNIVERSITY_ADMIN'
                  ? ['COLLEGE_ADMIN']
                  : [
                      'UNIVERSITY_ADMIN',
                      'COLLEGE_ADMIN',
                      'HOD',
                      'COORDINATOR',
                      'FACULTY',
                      'STUDENT',
                    ]
              ).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          {!college && field('tenantId', 'College tenant ID (if applicable)', false)}
          {!college && field('authorityId', 'University ID (if applicable)', false)}
          {field('departmentId', 'Department ID for HOD', false)}
          {field('sectionId', 'Section ID for coordinator', false)}
          {field('institutionCode', 'Institutional membership code (tenant roles)', false)}
          {field('permissions', 'Approved permission codes, comma separated')}
          {reason()}
          <button className={button} disabled={busy}>
            Submit for independent approval
          </button>
        </form>
      )}
      {allowed('identity.grantApprove') && (
        <form
          className="space-y-2"
          onSubmit={(e) =>
            submit(e, 'grants/review', (f) => ({
              id: get(f, 'id'),
              approve: get(f, 'decision') === 'approve',
              reason: get(f, 'reason'),
            }))
          }
        >
          <h3 className="font-semibold">Review role request</h3>
          {field('id', 'Request ID')}
          <label>
            Decision
            <select className={input} name="decision">
              <option value="approve">Approve</option>
              <option value="reject">Reject</option>
            </select>
          </label>
          {reason()}
          <button className={button} disabled={busy}>
            Record decision
          </button>
        </form>
      )}
      {allowed('identity.grantRevoke') && (
        <form
          className="space-y-2"
          onSubmit={(e) => submit(e, 'grants/revoke', (f) => ({ id: get(f, 'id') }))}
        >
          <h3 className="font-semibold">Revoke grant</h3>
          {field('id', 'Grant ID')}
          <button className={button} disabled={busy}>
            Revoke permission grant
          </button>
        </form>
      )}
      {college && allowed('membership.state') && (
        <form
          className="space-y-2"
          onSubmit={(e) =>
            submit(e, 'memberships/state', (f) => ({
              userId: get(f, 'userId'),
              tenantId: grant.tenant_id,
              status: get(f, 'status'),
            }))
          }
        >
          <h3 className="font-semibold">Membership status</h3>
          {field('userId', 'Member user ID')}
          <label>
            Status
            <select className={input} name="status">
              <option>ACTIVE</option>
              <option>SUSPENDED</option>
              <option>LEFT</option>
            </select>
          </label>
          <button className={button} disabled={busy}>
            Update membership
          </button>
        </form>
      )}
      {grant.role_code === 'SUPER_ADMIN' && allowed('identity.grantRevoke') && (
        <form
          className="space-y-2"
          onSubmit={(e) =>
            submit(e, 'accounts/state', (f) => ({
              userId: get(f, 'userId'),
              disabled: get(f, 'status') === 'suspend',
            }))
          }
        >
          <h3 className="font-semibold">Account status</h3>
          {field('userId', 'User ID')}
          <label>
            Status
            <select className={input} name="status">
              <option value="suspend">Suspend</option>
              <option value="restore">Restore</option>
            </select>
          </label>
          <button className={button} disabled={busy}>
            Update account
          </button>
        </form>
      )}
      {grant.role_code === 'SUPER_ADMIN' && allowed('tenant.activate') && (
        <>
          <form
            className="space-y-2"
            onSubmit={(e) =>
              submit(e, 'onboarding/propose', (f) => ({
                action: get(f, 'action'),
                collegeId: get(f, 'collegeId'),
                authorityId: get(f, 'authorityId'),
                evidence: get(f, 'evidence'),
                reason: get(f, 'reason'),
              }))
            }
          >
            <h3 className="font-semibold">Institutional access request</h3>
            <label>
              Action
              <select className={input} name="action">
                <option>ACTIVATE</option>
                <option>SUSPEND</option>
                <option>RESTORE</option>
              </select>
            </label>
            {field('collegeId', 'Verified college ID')}
            {field('authorityId', 'University ID')}
            {field('evidence', 'Registrar evidence reference')}
            {reason()}
            <button className={button} disabled={busy}>
              Propose institutional change
            </button>
          </form>
          <form
            className="space-y-2"
            onSubmit={(e) =>
              submit(e, 'onboarding/review', (f) => ({
                id: get(f, 'id'),
                approve: get(f, 'decision') === 'approve',
                reason: get(f, 'reason'),
              }))
            }
          >
            <h3 className="font-semibold">Independently review institution request</h3>
            {field('id', 'Institution request ID')}
            <label>
              Decision
              <select className={input} name="decision">
                <option value="approve">Approve</option>
                <option value="reject">Reject</option>
              </select>
            </label>
            {reason()}
            <button className={button} disabled={busy}>
              Record institution decision
            </button>
          </form>
        </>
      )}
    </section>
  );
}
