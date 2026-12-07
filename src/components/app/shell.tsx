"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/kit/icons";
import { Glyph } from "@/components/kit/glyph";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { Skeleton, ago } from "@/components/kit/primitives";
import { useWorkspace } from "@/lib/workspace";
import { CommandPalette } from "./palette";
import { NAV, labelFor } from "./nav";
import { QuestionIndex } from "./question-index";
import { DATASETS } from "@/lib/datasets";

const TABS = [["/app/", "Today"], ["/app/library/", "Library"], ["/app/dashboards/", "Dashboards"], ["/app/watchlist/", "Watch"], ["/app/data/", "Data"]] as const;
const BACK = ["/app/analytics/", "/app/activity/", "/app/team/", "/app/integrations/", "/app/billing/", "/app/settings/"];
const isHere = (path: string, href: string) => (href === "/app/" ? path === "/app/" || path === "/app" : path.startsWith(href.slice(0, -1)));
const backItems = () => NAV.flatMap((g) => g.items).filter((n) => BACK.includes(n.href));

/** Physical divider tabs: down the right edge of the page on wide screens, a row inside the menu on phones. */
function Dividers({ vertical = false, onNavigate }: { vertical?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const w = useWorkspace();
  const inBack = BACK.some((b) => isHere(path, b));
  const tabs: { href: string; label: string; on: boolean }[] = [...TABS.map(([href, label]) => ({ href, label, on: isHere(path, href) })), { href: "/app/settings/", label: "Workspace", on: inBack }];
  return (
    <nav aria-label="Sections">
      <ul className={vertical ? "flex flex-col gap-1.5" : "grid grid-cols-3 gap-1.5"}>{tabs.map((t) => (
        <li key={t.label}><Link href={t.href} onClick={onNavigate} aria-current={t.on ? "page" : undefined}
          className={`divider-tab ${vertical ? "divider-tab-v" : "flex min-h-11 items-center justify-center rounded-lg border border-border px-2"} text-[13px] font-semibold`}>
          {t.label}{t.href === "/app/watchlist/" && w.alerts.some((x) => x.firing) && <><span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-signal" /><span className="sr-only">, alert firing</span></>}</Link></li>
      ))}</ul>
    </nav>
  );
}

/** Search, alerts, theme and account live at the foot of the contents page. */
function Pocket({ onFind, onNavigate }: { onFind: () => void; onNavigate?: () => void }) {
  const w = useWorkspace();
  const r = useRouter();
  const btn = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-foreground/25 bg-card hover:bg-muted";
  return (
    <div className="border-t border-border p-4">
      <p className="text-xs leading-snug"><span className="block font-medium">{w.session?.name} · {w.session?.role}</span><span className="text-muted-foreground">{w.prefs.workspace} · sample data</span></p>
      <div className="mt-2.5 flex gap-2">
        <button onClick={() => { onNavigate?.(); onFind(); }} className={btn} aria-label="Search or jump to (Control or Command K)" title="Search or jump to (⌘K)"><Glyph name="search" /></button>
        <Bell />
        <ThemeToggle />
        <button aria-label="Sign out" title="Sign out" onClick={() => { w.signOut(); r.push("/"); }} className={btn}><Glyph name="out" /></button>
      </div>
    </div>
  );
}

function Contents({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const w = useWorkspace();
  const own = !(path === "/app/" || path === "/app" || path.startsWith("/app/ask"));
  return (
    <nav aria-label="Question contents" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4">
      <p className="kicker border-b border-border pb-1">Contents · {(w.dataset ?? DATASETS[0]).label}</p>
      <QuestionIndex onNavigate={onNavigate} />
      {own && <Link href="/app/ask/" onClick={onNavigate} className="mt-1 flex min-h-11 items-center gap-2.5 border-t border-border text-[13px] font-semibold hover:text-signal"><span aria-hidden="true" className="kicker w-5 text-signal">+</span>Write your own question</Link>}
    </nav>
  );
}

function Bell() {
  const w = useWorkspace();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = w.notes.filter((n) => !n.read).length;
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="dialog" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-foreground/25 bg-card hover:bg-muted">
        <Glyph name="bell" />{unread > 0 && <span className="absolute right-1.5 top-1.5 min-w-4 rounded-full bg-signal px-1 text-center font-mono text-[10px] leading-4 text-background">{unread}</span>}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="rise absolute bottom-full -left-14 z-50 mb-2 w-[min(18rem,calc(100vw-2rem))] rounded-lg border border-border border-t-2 border-t-signal bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-3 py-2"><p className="font-display font-semibold">Notifications</p>
            <button className="min-h-11 px-2 text-xs underline-offset-2 hover:underline disabled:opacity-50" disabled={!unread} onClick={() => w.markNotes(true)}>Mark all read</button></div>
          <ul className="max-h-80 overflow-auto">
            {w.notes.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">You are all caught up.</li>}
            {w.notes.map((n) => (
              <li key={n.id} className="border-b border-border last:border-0">
                <Link href={n.href ?? "/app/"} onClick={() => { w.markNotes(true, n.id); setOpen(false); }} className="flex gap-2 px-3 py-2.5 hover:bg-muted">
                  <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-signal"}`} />
                  <span className="min-w-0"><span className="block text-sm font-medium">{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span><span className="block text-xs text-muted-foreground">{n.body}</span><span className="kicker">{ago(n.at)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useWorkspace();
  return (
    <div className="app-chrome pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-col gap-2" role="region" aria-label="Notifications toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`rise pointer-events-auto flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm shadow-lg ${t.kind === "error" ? "border-red-500/60" : "border-border"} border-l-4 ${t.kind === "error" ? "border-l-red-500" : "border-l-accent"}`}>
          <span className="min-w-0 flex-1">{t.msg}</span>
          {t.undo && <button className="min-h-11 px-2 font-medium underline" onClick={() => { t.undo?.(); dismiss(t.id); }}>Undo</button>}
          <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="inline-flex min-h-11 min-w-11 items-center justify-center"><Glyph name="close" size={14} /></button>
        </div>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const w = useWorkspace();
  const r = useRouter();
  const path = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [cmd, setCmd] = useState(false);
  const here = labelFor(path);
  useEffect(() => { if (w.ready && !w.session) r.replace("/signin/"); }, [w.ready, w.session, r]);
  useEffect(() => { setDrawer(false); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmd((c) => !c); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { document.title = `${here?.label ?? "Workspace"} · InsightBoard AI`; }, [here]);
  if (!w.ready || !w.session) return <div className="mx-auto max-w-5xl space-y-4 p-6" role="status" aria-label="Loading workspace"><Skeleton className="h-10 w-64" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  const brand = (
    <Link href="/app/" className="flex min-h-11 items-center gap-2.5 px-4"><Logo /><span className="font-display text-lg font-extrabold leading-none tracking-tight">InsightBoard</span></Link>
  );
  const inBack = BACK.some((b) => isHere(path, b));
  return (
    <div className="flex min-h-screen flex-col lg:flex-row print:block">
      <a href="#main" className="app-chrome sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <aside aria-label="Contents page" className="app-chrome sticky top-0 z-40 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <span aria-hidden="true" className="spine" />
        <div className="border-b border-border py-3">{brand}</div>
        <Contents />
        <Pocket onFind={() => setCmd(true)} />
      </aside>
      <header className="app-chrome flex items-center justify-between border-b border-border bg-card py-2 pr-3 lg:hidden">
        {brand}
        <button onClick={() => setDrawer(true)} aria-label="Open menu" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-foreground/25 px-3 text-sm font-semibold hover:bg-muted"><Glyph name="menu" />Contents</button>
      </header>
      {drawer && (
        <div className="app-chrome fixed inset-0 z-50 lg:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawer(false); }}>
          <div className="absolute inset-0 bg-foreground/40" aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Menu" className="slide-in relative flex h-full w-80 max-w-[90vw] flex-col overflow-y-auto border-r border-border bg-card" onKeyDown={(e) => { if (e.key === "Escape") setDrawer(false); }}>
            <div className="flex items-center justify-between border-b border-border py-3 pr-2">{brand}<button aria-label="Close menu" data-autofocus autoFocus onClick={() => setDrawer(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center"><Glyph name="close" /></button></div>
            <div className="px-4 pt-4"><Dividers onNavigate={() => setDrawer(false)} /></div>
            <div className="flex-1"><Contents onNavigate={() => setDrawer(false)} /></div>
            <Pocket onFind={() => setCmd(true)} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main" className="app-main mx-auto w-full min-w-0 max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-8 lg:pl-10">
          {inBack && (
            <nav aria-label="Workspace" className="app-chrome mb-5 border-b border-border bg-background"><ul className="flex flex-wrap gap-x-1">{backItems().map((n) => (
              <li key={n.href}><Link href={n.href} aria-current={isHere(path, n.href) ? "page" : undefined} className="nav-link flex min-h-11 min-w-11 items-center justify-center px-2.5 text-sm hover:text-signal"><span className="nav-label">{n.label}</span></Link></li>))}</ul></nav>
          )}
          {children}
        </main>
        <footer className="app-chrome border-t border-border px-3 py-4 text-center text-xs text-muted-foreground">Sample workspace · all data is invented for this demo · built by Akshay Kumar</footer>
      </div>
      <div className="app-chrome sticky top-0 hidden h-screen shrink-0 pt-8 lg:block"><Dividers vertical /></div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
      <Toasts />
    </div>
  );
}
