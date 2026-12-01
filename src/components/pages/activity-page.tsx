"use client";
import { useMemo, useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Empty, PageHeader, dt, inputCls } from "@/components/kit/primitives";
import { toCSV } from "@/lib/csv";
import { useWorkspace } from "@/lib/workspace";

const PAGE = 25;
export function ActivityPage() {
  const w = useWorkspace();
  const [q, setQ] = useState(""); const [kind, setKind] = useState("all"); const [actor, setActor] = useState("all"); const [page, setPage] = useState(0);
  const kinds = useMemo(() => [...new Set(w.activity.map((a) => a.kind))].sort(), [w.activity]);
  const actors = useMemo(() => [...new Set(w.activity.map((a) => a.actor))].sort(), [w.activity]);
  const f = useMemo(() => { const t = q.trim().toLowerCase(); return w.activity.filter((a) => (kind === "all" || a.kind === kind) && (actor === "all" || a.actor === actor) && (!t || `${a.target} ${a.detail ?? ""} ${a.actor}`.toLowerCase().includes(t))); }, [w.activity, q, kind, actor]);
  const pages = Math.max(1, Math.ceil(f.length / PAGE)); const cur = Math.min(page, pages - 1);
  const exportCsv = () => { const u = URL.createObjectURL(new Blob([toCSV(["time", "actor", "type", "what", "detail"], f.map((a) => [new Date(a.at).toISOString(), a.actor, a.kind, a.target, a.detail ?? ""]))], { type: "text/csv" })); const el = document.createElement("a"); el.href = u; el.download = "insightboard-audit-log.csv"; el.click(); URL.revokeObjectURL(u); w.toast(`Exported ${f.length} events.`); };
  const reset = (fn: () => void) => { fn(); setPage(0); };
  return (
    <>
      <PageHeader title="Activity" lede="Audit log of questions, exports, sharing, access and settings. Older sample events are invented; new ones are yours." actions={<Button variant="outline" onClick={exportCsv} disabled={!f.length}><Glyph name="download" size={16} />Export CSV</Button>} />
      <Card>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1"><label htmlFor="aq" className="kicker">Search</label><input id="aq" type="search" value={q} onChange={(e) => reset(() => setQ(e.target.value))} className={`${inputCls} mt-1 w-full`} placeholder="Filter events…" /></div>
          <div><label htmlFor="ak" className="kicker">Type</label><select id="ak" value={kind} onChange={(e) => reset(() => setKind(e.target.value))} className={`${inputCls} mt-1 block`}><option value="all">All types</option>{kinds.map((k) => <option key={k}>{k}</option>)}</select></div>
          <div><label htmlFor="aa" className="kicker">Person</label><select id="aa" value={actor} onChange={(e) => reset(() => setActor(e.target.value))} className={`${inputCls} mt-1 block`}><option value="all">Everyone</option>{actors.map((k) => <option key={k}>{k}</option>)}</select></div>
        </div>
        {f.length === 0 ? <div className="mt-4"><Empty title="No events match" body="Try a different type or person." /></div> : (
          <div tabIndex={0} role="region" aria-label="Audit log" className="relative mt-3 overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm" data-testid="audit"><caption className="sr-only">Audit log</caption>
            <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3 font-medium">When</th><th scope="col" className="pr-3 font-medium">Who</th><th scope="col" className="pr-3 font-medium">Type</th><th scope="col" className="font-medium">What</th></tr></thead>
            <tbody>{f.slice(cur * PAGE, cur * PAGE + PAGE).map((a) => (<tr key={a.id} className="border-t border-border align-top"><td className="whitespace-nowrap py-2 pr-3 font-mono text-xs">{dt(a.at)}</td><td className="whitespace-nowrap pr-3">{a.actor}</td><td className="pr-3"><Badge>{a.kind}</Badge></td><td className="py-2 [overflow-wrap:anywhere]">{a.target}{a.detail && <span className="text-muted-foreground"> · {a.detail}</span>}</td></tr>))}</tbody></table></div>)}
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>{f.length} event{f.length === 1 ? "" : "s"} · page {cur + 1} of {pages}</span>
          <span className="flex gap-2"><Button variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</Button><Button variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</Button></span></div>
      </Card>
    </>
  );
}
