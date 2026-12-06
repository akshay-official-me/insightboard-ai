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
import { NAV, labelFor, type NavItem } from "./nav";
import { DATASETS } from "@/lib/datasets";

const MAIN = ["/app/", "/app/library/", "/app/dashboards/", "/app/watchlist/", "/app/data/"];

/** The notebook's question index is the navigation; every other page sits under it as a bookmark. */
function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const w = useWorkspace();
  const recorded = (w.dataset ?? DATASETS[0]).recorded.map((r) => r.question);
  const asked = w.history.filter((h) => h.kind === "question" && recorded.includes(h.text)).map((h) => h.text); // only ones demo mode can answer again
  const questions = [...new Set([...asked.slice(0, 3), ...recorded])].slice(0, 6);
  const onAsk = path.startsWith("/app/ask");
  const items = NAV.flatMap((g) => g.items);
  const main = items.filter((n) => MAIN.includes(n.href)), more = items.filter((n) => !MAIN.includes(n.href) && n.href !== "/app/ask/");
  const current = (href: string) => (href === "/app/" ? path === "/app/" || path === "/app" : path.startsWith(href.slice(0, -1)));
  const link = (n: NavItem) => (
    <li key={n.href}><Link href={n.href} onClick={onNavigate} aria-current={current(n.href) ? "page" : undefined} className="nav-link flex min-h-11 items-center gap-2 text-sm text-foreground hover:text-signal"><span className="nav-label">{n.label}</span>
      {n.href === "/app/watchlist/" && w.alerts.some((x) => x.firing) && <span className="ml-auto rounded-sm bg-signal px-1.5 font-mono text-[10px] text-background">FIRING</span>}</Link></li>
  );
  return (
    <nav aria-label="Workspace" tabIndex={-1} className="flex-1 overflow-y-auto px-4 pb-4">
      <Link href="/app/ask/" onClick={onNavigate} aria-current={onAsk ? "page" : undefined} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85"><Glyph name="plus" size={16} />Ask</Link>
      <p className="kicker mt-5 border-b border-border pb-1">Questions</p>
      <ol className="divide-y divide-dotted divide-border">{questions.map((text, i) => (
        <li key={text}><Link href={`/app/ask/?q=${encodeURIComponent(text)}`} onClick={(e) => { onNavigate?.(); if (onAsk) { e.preventDefault(); window.dispatchEvent(new CustomEvent("ib:ask", { detail: text })); } }}
          className="group flex min-h-11 items-start gap-2.5 py-2.5 text-[13px] leading-snug hover:text-signal"><span aria-hidden="true" className="kicker w-5 shrink-0 text-signal">{String(i + 1).padStart(2, "0")}</span><span className="line-clamp-2">{text}</span></Link></li>
      ))}</ol>
      <p className="kicker mt-5 border-b border-border pb-1">Notebook</p>
      <ul>{main.map(link)}</ul>
      <details className="group mt-2 border-t border-border" open={more.some((n) => current(n.href)) || undefined}>
        <summary className="kicker flex min-h-11 cursor-pointer items-center justify-between">Workspace pages<Glyph name="down" size={14} className="transition-transform group-open:rotate-180" /></summary>
        <ul>{more.map(link)}</ul>
      </details>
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
        <div role="dialog" aria-label="Notifications" className="rise absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-lg border border-border border-t-2 border-t-signal bg-card shadow-xl">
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
  return (
    <div className="flex min-h-screen print:block">
      <a href="#main" className="app-chrome sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <aside className="app-chrome sticky top-0 z-40 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <span aria-hidden="true" className="spine" />
        <div className="border-b border-border py-3">{brand}</div>
        <div className="flex min-h-0 flex-1 flex-col pt-3"><Nav /></div>
        <div className="border-t border-border p-4 text-xs"><p className="kicker">Workspace</p><p className="mt-0.5 truncate font-medium">{w.prefs.workspace}</p><p className="text-muted-foreground">Sample data · demo plan</p></div>
      </aside>
      {drawer && (
        <div className="app-chrome fixed inset-0 z-50 lg:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) setDrawer(false); }}>
          <div className="absolute inset-0 bg-foreground/40" aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Menu" className="slide-in relative flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-card" onKeyDown={(e) => { if (e.key === "Escape") setDrawer(false); }}>
            <div className="flex items-center justify-between border-b border-border py-3 pr-2">{brand}<button aria-label="Close menu" data-autofocus autoFocus onClick={() => setDrawer(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center"><Glyph name="close" /></button></div>
            <div className="flex min-h-0 flex-1 flex-col pt-3"><Nav onNavigate={() => setDrawer(false)} /></div>
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-chrome sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-2 backdrop-blur sm:px-6 lg:pl-8">
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-foreground/25 bg-card hover:bg-muted lg:hidden"><Glyph name="menu" /></button>
          <p className="kicker min-w-0 flex-1 truncate"><span className="hidden sm:inline">{w.prefs.workspace} · </span>{here?.label ?? "Workspace"}</p>
          <button onClick={() => setCmd(true)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-foreground/25 bg-card px-3 text-sm text-muted-foreground hover:bg-muted" aria-label="Open command palette (Control or Command K)">
            <Glyph name="search" /><span className="hidden sm:inline">Search or jump to…</span><kbd className="hidden rounded-sm border border-border px-1.5 font-mono text-[11px] sm:inline">⌘K</kbd></button>
          <Bell />
          <ThemeToggle />
          <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-mono text-xs text-primary-foreground">{w.session.name.split(" ").map((x) => x[0]).join("")}</span>
            <span className="text-xs leading-tight"><span className="block font-medium">{w.session.name}</span><span className="text-muted-foreground">{w.session.role}</span></span>
            <button aria-label="Sign out" onClick={() => { w.signOut(); r.push("/"); }} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-muted"><Glyph name="out" /></button>
          </div>
        </header>
        <main id="main" className="app-main mx-auto w-full min-w-0 max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-9 lg:pl-9">{children}</main>
        <footer className="app-chrome border-t border-border py-4 text-center text-xs text-muted-foreground">Sample workspace · all data is invented for this demo · built by Akshay Kumar</footer>
      </div>
      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
      <Toasts />
    </div>
  );
}
