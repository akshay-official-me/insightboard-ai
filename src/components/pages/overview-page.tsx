"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/kit/ui";
import { Skeleton, ago } from "@/components/kit/primitives";
import { ChangeCards } from "@/components/change-cards";
import { Dashboard } from "@/components/mini-dashboard";
import { buildAutoDashboard } from "@/lib/autodash";
import { useWorkspace } from "@/lib/workspace";
import { useState } from "react";

export function OverviewPage() {
  const w = useWorkspace();
  const r = useRouter();
  const [q, setQ] = useState("");
  const { schema, dataset } = w;
  useEffect(() => { void w.ensureData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.ready]);
  const dash = dataset ? { kpis: dataset.kpis, charts: dataset.charts, title: `${dataset.label} at a glance` } : schema ? { ...buildAutoDashboard(schema), title: `Auto dashboard: ${schema.table}` } : null;
  return (
    <>
      <div className="space-y-6">
        <section aria-labelledby="today-h">
          <h1 id="today-h" className="font-display text-4xl leading-[1.05] sm:text-5xl">Today’s page</h1>
          <form className="mt-5 flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (q.trim()) r.push(`/app/ask/?q=${encodeURIComponent(q.trim())}`); }}>
            <span aria-hidden="true" className="hidden pb-3 font-mono text-sm text-signal sm:block">[ ]</span>
            <label htmlFor="quick" className="sr-only">Ask a question</label>
            <input id="quick" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to know?" className="writeline min-h-14 min-w-0 flex-1 text-xl sm:text-2xl" />
            <Button type="submit" disabled={!q.trim()}>Ask</Button>
          </form>
        </section>
        {schema ? <ChangeCards key={`cc:${w.version}`} schema={schema} measures={dataset?.measures} version={w.version} /> : <Skeleton className="h-28 w-full" />}
        {dash && schema ? <Dashboard key={`${schema.table}:${dataset?.id ?? "up"}`} title={dash.title} kpis={dash.kpis} charts={dash.charts} version={w.version} /> : <><Skeleton className="h-24 w-full" /><Skeleton className="h-64 w-full" /></>}
        <Card>
          <div className="flex items-center justify-between"><h2 className="text-2xl">Recent activity</h2><Link className="min-h-11 py-2.5 text-sm underline underline-offset-2" href="/app/activity/">All activity</Link></div>
          <ul className="mt-2 divide-y divide-border">{w.activity.slice(0, 5).map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm"><span className="min-w-0 [overflow-wrap:anywhere]"><strong className="font-medium">{a.actor.split(" ")[0]}</strong> · {a.target}</span><span className="kicker shrink-0">{ago(a.at)}</span></li>))}</ul>
        </Card>
      </div>
    </>
  );
}
