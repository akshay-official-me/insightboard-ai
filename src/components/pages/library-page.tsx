"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Empty, PageHeader, Tabs, ago, inputCls } from "@/components/kit/primitives";
import { toCSV } from "@/lib/csv";
import { useWorkspace } from "@/lib/workspace";

type Row = { id: string; text: string; kind: "question" | "sql"; table: string; at: number };
const download = (name: string, text: string) => { const u = URL.createObjectURL(new Blob([text], { type: "text/csv" })); const a = document.createElement("a"); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); };

export function LibraryPage() {
  const w = useWorkspace();
  const r = useRouter();
  const [tab, setTab] = useState<"saved" | "history">("saved");
  const [q, setQ] = useState("");
  const [table, setTable] = useState("all");
  const [kind, setKind] = useState("all");
  const [sort, setSort] = useState("new");
  const [sel, setSel] = useState<string[]>([]);
  const rows: Row[] = useMemo(() => (tab === "saved" ? w.saved.map((s) => ({ id: s.id, text: s.question, kind: "question" as const, table: s.table, at: s.at ?? 0 })) : w.history), [tab, w.saved, w.history]);
  const tables = useMemo(() => [...new Set([...w.saved.map((s) => s.table), ...w.history.map((h) => h.table)].filter(Boolean))], [w.saved, w.history]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = rows.filter((x) => (!t || x.text.toLowerCase().includes(t)) && (table === "all" || x.table === table) && (kind === "all" || x.kind === kind));
    return f.sort((a, b) => (sort === "az" ? a.text.localeCompare(b.text) : sort === "old" ? a.at - b.at : b.at - a.at));
  }, [rows, q, table, kind, sort]);
  const ids = shown.map((x) => x.id);
  const allOn = ids.length > 0 && ids.every((i) => sel.includes(i));
  const open = (x: Row) => r.push(x.kind === "sql" ? `/app/ask/?sql=${encodeURIComponent(x.text)}` : `/app/ask/?q=${encodeURIComponent(x.text)}`);
  const remove = () => {
    const gone = rows.filter((x) => sel.includes(x.id));
    if (tab === "saved") { const prev = w.saved; w.setSaved(w.saved.filter((s) => !sel.includes(s.id))); w.toast(`Removed ${gone.length} saved question${gone.length === 1 ? "" : "s"}.`, "ok", () => w.setSaved(prev)); }
    else { const prev = w.history; w.setHistory(w.history.filter((s) => !sel.includes(s.id))); w.toast(`Removed ${gone.length} history item${gone.length === 1 ? "" : "s"}.`, "ok", () => w.setHistory(prev)); }
    setSel([]);
  };
  const exportSel = () => { const list = sel.length ? rows.filter((x) => sel.includes(x.id)) : shown; download(`insightboard-${tab}.csv`, toCSV(["text", "type", "table", "when"], list.map((x) => [x.text, x.kind, x.table, x.at ? new Date(x.at).toISOString() : ""]))); w.log("export", `Exported ${list.length} ${tab} items as CSV`); w.toast(`Exported ${list.length} rows.`); };
  return (
    <>
      <PageHeader title="Library" lede="Everything your team has asked and kept. Search, sort, and act on many at once." actions={<Link href="/app/ask/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"><Glyph name="plus" size={16} />New question</Link>} />
      <Tabs label="Library sections" value={tab} onChange={(t) => { setTab(t); setSel([]); }} items={[{ id: "saved", label: "Saved questions", count: w.saved.length }, { id: "history", label: "History", count: w.history.length }]} />
      <Card className="mt-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1"><label htmlFor="lq" className="kicker">Search</label><input id="lq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by words…" className={`${inputCls} mt-1 w-full`} /></div>
          <div><label htmlFor="lt" className="kicker">Table</label><select id="lt" value={table} onChange={(e) => setTable(e.target.value)} className={`${inputCls} mt-1 block`}><option value="all">All tables</option>{tables.map((t) => <option key={t}>{t}</option>)}</select></div>
          {tab === "history" && <div><label htmlFor="lk" className="kicker">Type</label><select id="lk" value={kind} onChange={(e) => setKind(e.target.value)} className={`${inputCls} mt-1 block`}><option value="all">All</option><option value="question">Questions</option><option value="sql">SQL</option></select></div>}
          <div><label htmlFor="ls" className="kicker">Sort</label><select id="ls" value={sort} onChange={(e) => setSort(e.target.value)} className={`${inputCls} mt-1 block`}><option value="new">Newest</option><option value="old">Oldest</option><option value="az">A to Z</option></select></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3" role="toolbar" aria-label="Bulk actions">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={allOn} onChange={() => setSel(allOn ? [] : ids)} aria-label="Select all shown" />{sel.length ? `${sel.length} selected` : `${shown.length} shown`}</label>
          <Button variant="outline" onClick={exportSel} disabled={!shown.length}><Glyph name="download" size={16} />Export CSV</Button>
          <Button variant="outline" onClick={remove} disabled={!sel.length}><Glyph name="trash" size={16} />Remove</Button>
          {tab === "history" && <Button variant="outline" onClick={() => { const prev = w.history; w.setHistory([]); w.toast("History cleared.", "ok", () => w.setHistory(prev)); }} disabled={!w.history.length}>Clear all</Button>}
        </div>
        {shown.length === 0 ? (
          <div className="mt-4"><Empty title={rows.length ? "Nothing matches those filters" : tab === "saved" ? "No saved questions yet" : "No history yet"} body={rows.length ? "Clear the search or pick another table." : "Ask a question and use Save to keep it here for the whole team."} action={rows.length ? <Button variant="outline" onClick={() => { setQ(""); setTable("all"); setKind("all"); }}>Clear filters</Button> : <Link href="/app/ask/" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Ask a question</Link>} /></div>
        ) : (
          <ul className="mt-2 divide-y divide-border" data-testid="library-list">{shown.map((x) => (
            <li key={x.id} className="flex items-center gap-2">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={sel.includes(x.id)} onChange={() => setSel(sel.includes(x.id) ? sel.filter((i) => i !== x.id) : [...sel, x.id])} aria-label={`Select: ${x.text.slice(0, 60)}`} />
              <button onClick={() => open(x)} className="min-h-11 min-w-0 flex-1 py-2 text-left"><span className={`block text-sm ${x.kind === "sql" ? "font-mono text-xs" : ""} [overflow-wrap:anywhere]`}>{x.text}</span><span className="kicker">{x.kind === "sql" ? "SQL" : "Question"} · {x.table || "any table"}{x.at ? ` · ${ago(x.at)}` : ""}</span></button>
              <Glyph name="arrow" className="hidden shrink-0 text-muted-foreground sm:block" />
            </li>))}</ul>
        )}
      </Card>
    </>
  );
}
