'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  Network,
  Database,
  Server,
  RefreshCw,
  Sun,
  Moon,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  Layers3,
  Github,
  ArrowRight,
  Menu,
  X,
} from 'lucide-react';
import { Badge, Button, cn } from '@clearcampus/ui';
import { healthSchema } from '@clearcampus/validation';
import type { HealthResponse } from '@clearcampus/types';
type Snapshot = { health: HealthResponse | null; readiness: HealthResponse | null };
const nav = [
  { label: 'Overview', href: '#overview', Icon: LayoutDashboard },
  { label: 'System architecture', href: '#architecture', Icon: Network },
  { label: 'Environment', href: '#environment', Icon: Server },
];
function stateBadge(state: 'online' | 'offline' | 'checking') {
  const map = {
    online: {
      label: 'Connected',
      Icon: CheckCircle2,
      classes: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
    },
    offline: {
      label: 'Unavailable',
      Icon: CircleAlert,
      classes: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20',
    },
    checking: { label: 'Checking', Icon: CircleDashed, classes: 'text-muted-foreground bg-muted' },
  };
  const { label, Icon, classes } = map[state];
  return (
    <Badge className={classes}>
      <Icon size={13} />
      {label}
    </Badge>
  );
}
async function requestSnapshot(signal?: AbortSignal): Promise<Snapshot> {
  try {
    const response = await fetch('/api/status', { cache: 'no-store', signal });
    if (!response.ok) throw new Error('status unavailable');
    const x = await response.json();
    const h = healthSchema.safeParse(x.health),
      r = healthSchema.safeParse(x.readiness);
    return { health: h.success ? h.data : null, readiness: r.success ? r.data : null };
  } catch {
    return { health: null, readiness: null };
  }
}
const themeQuery = '(prefers-color-scheme: dark)';
function themeSnapshot() {
  try {
    const preferred = localStorage.getItem('cc-theme');
    return preferred === 'dark' || (!preferred && window.matchMedia(themeQuery).matches);
  } catch {
    return window.matchMedia(themeQuery).matches;
  }
}
function subscribeTheme(notify: () => void) {
  const media = window.matchMedia(themeQuery);
  window.addEventListener('cc-theme-change', notify);
  window.addEventListener('storage', notify);
  media.addEventListener('change', notify);
  return () => {
    window.removeEventListener('cc-theme-change', notify);
    window.removeEventListener('storage', notify);
    media.removeEventListener('change', notify);
  };
}
export function Workspace() {
  const dark = useSyncExternalStore(subscribeTheme, themeSnapshot, () => false);
  const [mobile, setMobile] = useState(false),
    [loading, setLoading] = useState(true),
    [snapshot, setSnapshot] = useState<Snapshot>({ health: null, readiness: null }),
    [updated, setUpdated] = useState<string | null>(null);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  function toggle() {
    try {
      localStorage.setItem('cc-theme', dark ? 'light' : 'dark');
      window.dispatchEvent(new Event('cc-theme-change'));
    } catch {
      document.documentElement.classList.toggle('dark', !dark);
    }
  }
  const applyStatus = (next: Snapshot) => {
    setSnapshot(next);
    setUpdated(new Date().toLocaleTimeString());
    setLoading(false);
  };
  const refresh = () => {
    setLoading(true);
    void requestSnapshot().then(applyStatus);
  };
  useEffect(() => {
    const controller = new AbortController();
    void requestSnapshot(controller.signal).then((next) => {
      if (!controller.signal.aborted) {
        setSnapshot(next);
        setUpdated(new Date().toLocaleTimeString());
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, []);
  const apiState = loading ? 'checking' : snapshot.health?.status === 'ok' ? 'online' : 'offline';
  const dbState = loading
    ? 'checking'
    : snapshot.readiness?.database === 'connected'
      ? 'online'
      : 'offline';
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#overview"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-3 focus:bg-background focus:p-3"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-64 flex-col border-r border-border bg-card px-5 py-6 lg:flex',
          mobile ? 'flex' : 'hidden',
        )}
      >
        <div className="flex items-center gap-3 pb-12">
          <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap size={24} />
          </span>
          <div>
            <div className="text-xl font-bold tracking-tight">
              ClearCampus<span className="text-primary">.</span>
            </div>
            <p className="text-xs text-muted-foreground">Academic operations</p>
          </div>
          <Button
            aria-label="Close navigation"
            variant="ghost"
            size="icon"
            className="ml-auto lg:hidden"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </Button>
        </div>
        <nav aria-label="Workspace">
          <p className="mb-3 px-3 text-xs font-medium text-muted-foreground">WORKSPACE</p>
          {nav.map(({ label, href, Icon }, index) => (
            <a
              key={href}
              href={href}
              onClick={() => setMobile(false)}
              className={cn(
                'mb-1 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                index === 0 && 'bg-primary/10 text-primary',
              )}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border border-border bg-muted/35 p-4">
          <ShieldCheck className="mb-3 text-primary" size={22} />
          <p className="text-sm font-semibold">Development foundation</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            No student records or authenticated actions are available in this phase.
          </p>
        </div>
      </aside>
      <div className="lg:ml-64">
        <header className="sticky top-0 z-20 flex h-17 items-center justify-between border-b border-border bg-background/90 px-5 backdrop-blur-lg sm:px-9">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobile(!mobile)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </Button>
            <span className="text-sm font-semibold">Workspace overview</span>
            <span className="hidden text-sm text-muted-foreground sm:inline">/ Foundation</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="hidden bg-muted sm:inline-flex">F04 · Development</Badge>
            <Button
              variant="outline"
              size="icon"
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggle}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
          </div>
        </header>
        <main id="overview" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-9 sm:px-9 sm:py-12">
          <section className="relative overflow-hidden rounded-2xl bg-[#122b43] p-7 text-white sm:p-10">
            <div
              className="absolute -right-10 -top-25 size-80 rounded-full border border-white/10"
              aria-hidden="true"
            />
            <div
              className="absolute right-4 top-5 size-64 rounded-full border border-white/10"
              aria-hidden="true"
            />
            <div
              className="absolute -right-24 -bottom-32 size-96 rounded-full bg-[#238c8a]/15"
              aria-hidden="true"
            />
            <div className="relative max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-cyan-100">
                <span className="size-2 rounded-full bg-teal-300" />
                F04 · Foundation
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                A connected campus.
                <br className="hidden sm:block" /> Built on trust.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-slate-300 sm:text-base">
                The secure development foundation for academic records, faculty workflows and
                examination clearance.
              </p>
              <a
                href="#environment"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-200"
              >
                Check environment <ArrowRight size={16} />
              </a>
            </div>
          </section>
          <section id="environment" className="mt-10 scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Environment status</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Live service and database readiness checks.
                </p>
              </div>
              <Button variant="outline" onClick={() => void refresh()} disabled={loading}>
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
              </Button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2" aria-live="polite">
              <article className="rounded-xl border border-border bg-card p-5">
                <div className="flex justify-between gap-2">
                  <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Server size={23} />
                  </span>
                  {stateBadge(apiState)}
                </div>
                <h3 className="mt-5 text-lg font-semibold">Express API</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Versioned service · /api/v1/health
                </p>
                <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  {snapshot.health
                    ? 'Request verified: ' + snapshot.health.requestId.slice(0, 8)
                    : 'No successful health response yet'}
                </div>
              </article>
              <article className="rounded-xl border border-border bg-card p-5">
                <div className="flex justify-between gap-2">
                  <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Database size={23} />
                  </span>
                  {stateBadge(dbState)}
                </div>
                <h3 className="mt-5 text-lg font-semibold">PostgreSQL</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Prisma connection · /api/v1/ready
                </p>
                <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  {dbState === 'online' ? 'Database query succeeded' : 'Readiness is not confirmed'}
                </div>
              </article>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {updated ? 'Last checked at ' + updated : 'Checking services…'}
            </p>
          </section>
          <section id="architecture" className="mt-10 scroll-mt-24">
            <h2 className="text-xl font-bold">System architecture</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Planned modules are isolated from the live foundation.
            </p>
            <div className="mt-5 rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="grid gap-5 sm:grid-cols-3">
                {[
                  { Icon: Layers3, title: 'Web application', detail: 'Next.js · shared UI' },
                  { Icon: Network, title: 'API gateway', detail: 'Express · scoped contracts' },
                  { Icon: Database, title: 'Data foundation', detail: 'Prisma · PostgreSQL' },
                ].map(({ Icon, title, detail }) => (
                  <div className="flex items-start gap-3" key={title}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                      <Icon size={20} />
                    </span>
                    <div>
                      <h3 className="font-semibold text-sm">{title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 border-t border-border pt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  Academic catalog and identity workflows are not implemented in F04.
                </span>
                <a
                  href="https://github.com/abhasj05204/ClearCampus"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  <Github size={16} /> Repository <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </section>
          <footer className="mt-10 border-t border-border pt-5 text-xs text-muted-foreground">
            ClearCampus · Development foundation · No production data
          </footer>
        </main>
      </div>
    </div>
  );
}
