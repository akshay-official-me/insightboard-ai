"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Glyph, type GlyphName } from "@/components/kit/glyph";
import { Modal } from "@/components/kit/primitives";
import { DATASETS } from "@/lib/datasets";
import { useWorkspace } from "@/lib/workspace";
import { NAV } from "./nav";

type Item = { id: string; label: string; hint: string; icon: GlyphName; run: () => void };
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const r = useRouter();
  const w = useWorkspace();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => r.push(href);
    const toggleTheme = () => { const d = !document.documentElement.classList.contains("dark"); document.documentElement.classList.toggle("dark", d); try { localStorage.setItem("theme", d ? "dark" : "light"); } catch { /* private mode */ } };
    return [
      ...NAV.flatMap((g) => g.items).map((n) => ({ id: n.href, label: `Go to ${n.label}`, hint: "Page", icon: n.icon, run: go(n.href) })),
      { id: "new-q", label: "New question", hint: "Action", icon: "plus" as GlyphName, run: go("/app/ask/") },
      { id: "upload", label: "Upload a CSV file", hint: "Action", icon: "download" as GlyphName, run: go("/app/data/?upload=1") },
      { id: "theme", label: "Toggle light / dark", hint: "Action", icon: "sun" as GlyphName, run: toggleTheme },
      { id: "print", label: "Print the dashboard", hint: "Action", icon: "boards" as GlyphName, run: go("/app/dashboards/?print=1") },
      { id: "signout", label: "Sign out", hint: "Action", icon: "out" as GlyphName, run: () => { w.signOut(); r.push("/"); } },
      ...DATASETS.map((d) => ({ id: `ds-${d.id}`, label: `Open dataset: ${d.label}`, hint: "Dataset", icon: "data" as GlyphName, run: () => { void w.loadDataset(d); r.push("/app/data/"); } })),
      ...DATASETS.flatMap((d) => d.recorded.map((x) => ({ id: `rq-${x.id}`, label: x.question, hint: `Ask · ${d.label}`, icon: "ask" as GlyphName, run: go(`/app/ask/?q=${encodeURIComponent(x.question)}`) }))),
      ...w.saved.slice(0, 10).map((s) => ({ id: `sv-${s.id}`, label: s.question, hint: "Saved question", icon: "star" as GlyphName, run: go(`/app/ask/?q=${encodeURIComponent(s.question)}`) })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, w.saved, w.loadDataset, w.signOut]);
  const shown = useMemo(() => { const t = q.trim().toLowerCase(); return (t ? items.filter((x) => `${x.label} ${x.hint}`.toLowerCase().includes(t)) : items.slice(0, 12)).slice(0, 12); }, [items, q]);
  useEffect(() => { if (open) { setQ(""); setI(0); } }, [open]);
  useEffect(() => { list.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);
  const pick = (x?: Item) => { if (!x) return; onClose(); x.run(); };
  return (
    <Modal open={open} onClose={onClose} title="Command palette" wide>
      <div role="combobox" aria-expanded="true" aria-haspopup="listbox" aria-controls="cmd-list">
        <label htmlFor="cmd-q" className="sr-only">Type a command or search</label>
        <input id="cmd-q" data-autofocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Jump to a page, dataset, saved question…" autoComplete="off" aria-activedescendant={shown[i] ? `cmd-${i}` : undefined}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, shown.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); } else if (e.key === "Enter") { e.preventDefault(); pick(shown[i]); } }}
          className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" />
      </div>
      <ul id="cmd-list" ref={list} role="listbox" aria-label="Results" className="mt-2 max-h-80 overflow-auto">
        {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches “{q}”.</li>}
        {shown.map((x, n) => (
          <li key={x.id} id={`cmd-${n}`} data-i={n} role="option" aria-selected={n === i} onMouseMove={() => setI(n)} onClick={() => pick(x)}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm ${n === i ? "bg-muted" : ""}`}>
            <Glyph name={x.icon} className="shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate">{x.label}</span><span className="kicker shrink-0">{x.hint}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">↑ ↓ to move · Enter to run · Esc to close</p>
    </Modal>
  );
}
