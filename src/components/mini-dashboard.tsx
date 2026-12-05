"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/kit/ui";
import { ResultChart } from "@/components/result-chart";
import { runSQL, type QueryResult } from "@/lib/duck";
import type { ChartSpec } from "@/lib/chart";
import type { DashChart, Kpi } from "@/lib/datasets";

const fmtN = (v: unknown, f?: Kpi["fmt"]) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "n/a";
  if (f === "money") return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: Math.abs(n) >= 1e6 ? "compact" : "standard", maximumFractionDigits: 0 }).format(n);
  if (f === "pct") return `${n}%`;
  return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(n);
};

type Loaded<T> = { item: T; res?: QueryResult; err?: string };
async function runAll<T extends { sql: string }>(items: T[]): Promise<Loaded<T>[]> {
  const out: Loaded<T>[] = [];
  for (const item of items) { // sequential: one DuckDB worker, and a failed tile must not break the others
    try { out.push({ item, res: await runSQL(item.sql) }); } catch (e) { out.push({ item, err: (e as Error).message }); }
  }
  return out;
}

export function MiniChart({ title, res, type, onRemove, wide }: { title: string; res: QueryResult; type: ChartSpec["type"]; onRemove?: () => void; wide?: boolean }) {
  const y = res.columns.findIndex((_, i) => i > 0 && typeof res.rows[0]?.[i] === "number");
  return (
    <figure className={`min-w-0 break-inside-avoid rounded-lg border border-border bg-background/40 p-3 ${wide ? "md:col-span-2" : ""}`}>
      <figcaption className="flex items-start justify-between gap-2 text-sm font-medium"><span className="[overflow-wrap:anywhere]">{title}</span>
        {onRemove && <button className="print:hidden min-h-11 min-w-11 shrink-0 px-1 text-xs text-muted-foreground hover:text-foreground" aria-label={`Remove from dashboard: ${title}`} onClick={onRemove}>Remove</button>}
      </figcaption>
      {y < 0 || res.rows.length < 1 ? <p className="mt-2 text-sm text-muted-foreground">Nothing to chart for this query.</p> : (
        <>
          <ResultChart compact wide={wide} spec={{ type, x: 0, y }} rows={res.rows} xLabel={res.columns[0]} yLabel={res.columns[y]} />
          <details className="mt-1 print:hidden"><summary className="min-h-11 cursor-pointer py-2.5 text-xs text-muted-foreground">Show the numbers</summary>
            <div tabIndex={0} role="region" aria-label={`${title} data`} className="max-h-48 overflow-auto"><table className="w-full text-left text-xs"><caption className="sr-only">{title}</caption>
              <thead><tr>{res.columns.map((c) => <th key={c} scope="col" className="px-2 py-1 font-medium">{c}</th>)}</tr></thead>
              <tbody>{res.rows.slice(0, 50).map((r, i) => <tr key={i} className="border-t border-border">{r.map((v, j) => <td key={j} className="px-2 py-1 tabular-nums">{typeof v === "number" ? fmtN(v) : String(v ?? "")}</td>)}</tr>)}</tbody></table></div>
          </details>
        </>
      )}
    </figure>
  );
}

/** KPI tiles + charts computed by running each query (through the SQL guard) against the loaded tables. */
export function Dashboard({ title, kpis, charts, version }: { title: string; kpis: Kpi[]; charts: DashChart[]; version: string }) {
  const [state, setState] = useState<{ k: Loaded<Kpi>[]; c: Loaded<DashChart>[] } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => { const k = await runAll(kpis); const c = await runAll(charts); if (live) setState({ k, c }); })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  return (
    <Card data-testid="auto-dashboard" className="print:hidden">
      <h2 className="text-lg font-semibold [overflow-wrap:anywhere]">{title}</h2>
      {!state ? <p className="mt-2 text-sm text-muted-foreground" role="status">Building dashboard…</p> : (
        <>
          <dl className={`mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 ${state.k.length > 4 ? "lg:grid-cols-5" : state.k.length === 4 ? "lg:grid-cols-4" : ""}`}>
            {state.k.map(({ item, res, err }) => (
              <div key={item.label} className="min-w-0 rounded-lg border border-border border-l-2 border-l-signal bg-background/40 p-3">
                <dt className="kicker [overflow-wrap:anywhere]">{item.label}</dt>
                <dd className="mt-1 font-display text-3xl font-semibold leading-none tabular-nums">{err ? "n/a" : fmtN(res?.rows[0]?.[0], item.fmt)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {state.c.map(({ item, res, err }, i) => err || !res ? <p key={item.title} className="text-sm text-muted-foreground">{item.title}: could not be built ({err}).</p> : <MiniChart key={item.title} title={item.title} res={res} type={item.type} wide={i === 0 && state.c.length % 2 === 1} />)}
          </div>
        </>
      )}
    </Card>
  );
}

export function PinnedBoard({ pins, version, onRemove }: { pins: { id: string; title: string; sql: string; type: ChartSpec["type"] }[]; version: string; onRemove?: (id: string) => void }) {
  const [rows, setRows] = useState<Loaded<(typeof pins)[number]>[] | null>(null);
  useEffect(() => {
    let live = true;
    (async () => { const r = await runAll(pins); if (live) setRows(r); })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, pins.map((p) => p.id).join(",")]);
  if (!rows) return <p className="text-sm text-muted-foreground" role="status">Loading pinned charts…</p>;
  return (
    <div className={`grid gap-4 md:grid-cols-2 ${rows.length > 4 ? "print:grid-cols-3" : "print:grid-cols-2"}`} data-testid="pinned-board">
      {rows.map(({ item, res, err }, i) => err || !res
        ? <p key={item.id} role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">“{item.title}” was blocked or failed: {err}</p>
        : <MiniChart key={item.id} title={item.title} res={res} type={item.type} wide={i === 0 && rows.length % 2 === 1} onRemove={onRemove ? () => onRemove(item.id) : undefined} />)}
    </div>
  );
}
