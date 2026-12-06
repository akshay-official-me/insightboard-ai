"use client";
/* eslint-disable react-hooks/purity -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useMemo, useState } from "react";
import { Card } from "@/components/kit/ui";
import { PageHeader, Stat, inputCls } from "@/components/kit/primitives";
import { ResultChart } from "@/components/result-chart";
import { shortDay } from "@/lib/chart";
import { useWorkspace } from "@/lib/workspace";
import type { Activity } from "@/lib/seed";

const day = (t: number) => new Date(t).toISOString().slice(0, 10);
function group<T>(items: T[], key: (x: T) => string) { const m = new Map<string, number>(); items.forEach((x) => m.set(key(x), (m.get(key(x)) ?? 0) + 1)); return m; }
const top = (m: Map<string, number>, n = 6) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, v] as unknown[]);

function Fig({ title, takeaway, rows, type, x, y }: { title: string; takeaway: string; rows: unknown[][]; type: "bar" | "line" | "area"; x: string; y: string }) {
  return (
    <Card><h2 className="text-base font-semibold">{title}</h2><p className="text-xs text-muted-foreground">{takeaway}</p>
      {rows.length ? <ResultChart spec={{ type, x: 0, y: 1 }} rows={rows} xLabel={x} yLabel={y} /> : <p className="mt-3 text-sm text-muted-foreground">Not enough activity yet.</p>}
      <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2.5 text-xs text-muted-foreground">Show the numbers</summary>
        <div tabIndex={0} role="region" aria-label={`${title} data`} className="max-h-48 overflow-auto"><table className="w-full text-left text-xs"><caption className="sr-only">{title}</caption><thead><tr><th scope="col" className="px-2 py-1">{x}</th><th scope="col" className="px-2 py-1">{y}</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border"><td className="px-2 py-1">{/^\d{2}-\d{2}$/.test(String(r[0])) ? shortDay(String(r[0])) : String(r[0])}</td><td className="px-2 py-1 tabular-nums">{String(r[1])}</td></tr>)}</tbody></table></div></details>
    </Card>
  );
}

/** Built from this workspace's own activity log: questions, SQL runs, latency, who asks what. */
export function AnalyticsPage() {
  const w = useWorkspace();
  const [range, setRange] = useState(30);
  const list: Activity[] = useMemo(() => w.activity.filter((a) => (a.kind === "question" || a.kind === "sql") && a.at > Date.now() - range * 864e5), [w.activity, range]);
  const days = useMemo(() => { const m = group(list, (a) => day(a.at)); const out: unknown[][] = []; for (let i = range - 1; i >= 0; i--) { const d = day(Date.now() - i * 864e5); out.push([d.slice(5), m.get(d) ?? 0]); } return out; }, [list, range]);
  const lat = useMemo(() => { const by = new Map<string, number[]>(); list.forEach((a) => { if (a.ms) by.set(day(a.at).slice(5), [...(by.get(day(a.at).slice(5)) ?? []), a.ms]); }); return [...by.entries()].sort().map(([d, v]) => [d, Math.round(v.reduce((s, x) => s + x, 0) / v.length)] as unknown[]); }, [list]);
  const bySource = top(group(list, (a) => (a.source === "ai" ? "AI-written" : a.source === "sql" ? "Own SQL" : "Recorded")));
  const byTable = top(group(list.filter((a) => a.table), (a) => a.table!));
  const byPerson = top(group(list, (a) => a.actor.split(" ")[0]));
  const topQ = top(group(list.filter((a) => a.kind === "question"), (a) => a.target), 5);
  const avg = list.length ? Math.round(list.reduce((s, a) => s + (a.ms ?? 0), 0) / list.length) : 0;
  const aiShare = list.length ? Math.round((100 * list.filter((a) => a.source === "ai").length) / list.length) : 0;
  const peak = [...days].sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  return (
    <>
      <PageHeader title="Analytics" lede="How your team uses data, computed from this workspace's own activity log (sample history plus whatever you do here)." actions={
        <div><label htmlFor="rg" className="kicker mr-2">Range</label><select id="rg" value={range} onChange={(e) => setRange(Number(e.target.value))} className={inputCls}><option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option></select></div>} />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Queries" value={list.length.toLocaleString("en")} note={`last ${range} days`} />
          <Stat label="Average speed" value={`${avg} ms`} note="average run time" />
          <Stat label="AI-written share" value={`${aiShare}%`} note="rest are recorded or SQL" />
          <Stat label="Busiest day" value={peak ? shortDay(String(peak[0])) : "n/a"} note={peak ? `${peak[1]} queries` : ""} />
        </div>
        <Fig title="Are people using it more?" takeaway={`${list.length} queries over ${range} days; weekends are quiet.`} rows={days} type="area" x="day" y="queries" />
        <div className="grid gap-4 md:grid-cols-2">
          <Fig title="How are answers produced?" takeaway="Share of queries by how the SQL was made." rows={bySource} type="bar" x="source" y="queries" />
          <Fig title="Which data gets the most questions?" takeaway={byTable[0] ? `${byTable[0][0]} leads with ${byTable[0][1]} queries.` : "No queries yet."} rows={byTable} type="bar" x="table" y="queries" />
          <Fig title="Who asks the most?" takeaway={byPerson[0] ? `${byPerson[0][0]} is the most active member.` : "No queries yet."} rows={byPerson} type="bar" x="person" y="queries" />
          <Fig title="How fast are answers?" takeaway="Average milliseconds per day; AI-written queries are slower." rows={lat} type="line" x="day" y="avg ms" />
        </div>
        <Fig title="What do people ask most?" takeaway="The five most repeated questions: candidates for a pinned dashboard." rows={topQ} type="bar" x="question" y="times" />
      </div>
    </>
  );
}
