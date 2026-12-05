"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { PageHeader, Skeleton, ago } from "@/components/kit/primitives";
import { ChangeCards } from "@/components/change-cards";
import { Dashboard } from "@/components/mini-dashboard";
import { buildAutoDashboard } from "@/lib/autodash";
import { useWorkspace } from "@/lib/workspace";
import { DATASETS } from "@/lib/datasets";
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
      <PageHeader title="Today’s page" lede={`${w.prefs.workspace} · sample workspace. Ask a question, or read what moved since last month.`}
        actions={<Link href="/app/ask/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85"><Glyph name="plus" size={16} />New question</Link>} />
      <div className="space-y-5">
        <Card className="ruled !pl-14 sm:!pl-16">
          <h2 className="text-2xl">What do you want to know?</h2>
          <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (q.trim()) r.push(`/app/ask/?q=${encodeURIComponent(q.trim())}`); }}>
            <label htmlFor="quick" className="sr-only">Ask a question</label>
            <input id="quick" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Which region earns the most revenue?" className="min-h-12 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-base" />
            <Button type="submit" disabled={!q.trim()}>Ask</Button>
          </form>
          <ol className="mt-4 divide-y divide-border border-t border-border">{DATASETS[0].recorded.slice(0, 3).map((x, n) => <li key={x.id}><Link className="group flex min-h-11 items-center gap-3 py-2 text-sm font-medium hover:text-signal" href={`/app/ask/?q=${encodeURIComponent(x.question)}`}><span aria-hidden="true" className="kicker w-5">0{n + 1}</span><span className="min-w-0 flex-1">{x.question}</span><span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></Link></li>)}</ol>
        </Card>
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
