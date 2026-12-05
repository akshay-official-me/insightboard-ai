"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Glyph } from "./glyph";
import { Button } from "./ui";

export function PageHeader({ title, lede, actions }: { title: string; lede?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {lede && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden="true" className={cn("skeleton rounded", className)} />;

export function Empty({ title, body, action, art }: { title: string; body: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-foreground/30 px-4 py-10 text-center">
      {art}
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{body}</p>
      {action}
    </div>
  );
}
export function ErrorBox({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
      <span className="flex items-start gap-2"><Glyph name="warn" className="mt-0.5 shrink-0" />{children}</span>
      {onRetry && <Button variant="outline" onClick={onRetry}>Retry</Button>}
    </div>
  );
}
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-border">
      {items.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn("min-h-11 border-b-2 px-3 text-sm font-medium -mb-px", value === t.id ? "border-signal text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
export const inputCls = "min-h-11 min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm";

/** Accessible modal: focus moves in, Escape and the backdrop close it, Tab stays inside. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    (el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>("input, select, textarea") ?? el)?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab" && el) {
        const f = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("keydown", key, true); prev?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cn("rise max-h-[92vh] w-full overflow-auto rounded-t-lg border border-border border-t-2 border-t-signal bg-card p-5 shadow-2xl sm:rounded-lg", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-muted"><Glyph name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: string; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0 rounded-lg border border-border border-l-2 border-l-signal bg-background/40 p-3">
      <p className="kicker">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold leading-none tabular-nums">{value}</p>
      {note && <p className={cn("mt-1.5 text-xs", tone === "down" ? "text-signal" : "text-muted-foreground")}>{note}</p>}
    </div>
  );
}
export const ago = (t: number) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now"; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400); return d === 1 ? "yesterday" : d < 45 ? `${d} days ago` : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
export const dt = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
