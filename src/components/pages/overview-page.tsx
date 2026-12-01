"use client";
/* eslint-disable react-hooks/purity -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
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
  const steps = [
    { done: w.activity.some((a) => a.kind === "question" && a.at > Date.now() - 864e5 * 365 && a.actor === w.session?.name && a.id.startsWith("l")), label: "Ask your first question", href: "/app/ask/" },
    { done: w.saved.length > 0, label: "Save a question to the Library", href: "/app/ask/" },
    { done: w.board.pins.length > 0, label: "Pin a chart to a dashboard", href: "/app/ask/" },
    { done: w.alerts.some((a) => a.enabled), label: "Turn on a metric alert", href: "/app/watchlist/" },
    { done: w.members.length > 1, label: "Invite a teammate", href: "/app/team/" },
  ];
  const doneN = steps.filter((s) => s.done).length;
  const dash = dataset ? { kpis: dataset.kpis, charts: dataset.charts, title: `${dataset.label} at a glance` } : schema ? { ...buildAutoDashboard(schema), title: `Auto dashboard: ${schema.table}` } : null;
  return (
    <>
      <PageHeader title={`Good day, ${w.session?.name.split(" ")[0]}`} lede={`${w.prefs.workspace} · sample workspace. What changed in your numbers, and what to do next.`}
        actions={<Link href="/app/ask/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85"><Glyph name="plus" size={16} />New question</Link>} />
      <div className="space-y-6">
        <Card>
          <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (q.trim()) r.push(`/app/ask/?q=${encodeURIComponent(q.trim())}`); }}>
            <label htmlFor="quick" className="sr-only">Ask a question</label>
            <input id="quick" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask your data anything, e.g. Which region earns the most revenue?" className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
            <Button type="submit" disabled={!q.trim()}>Ask</Button>
          </form>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">Try:{DATASETS[0].recorded.slice(0, 3).map((x) => <Link key={x.id} className="inline-flex min-h-11 items-center underline underline-offset-2" href={`/app/ask/?q=${encodeURIComponent(x.question)}`}>{x.question}</Link>)}</p>
        </Card>
        {doneN < steps.length && (
          <Card data-testid="checklist">
            <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">Get set up</h2><span className="font-mono text-xs text-muted-foreground">{doneN}/{steps.length}</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded bg-muted" role="progressbar" aria-valuenow={doneN} aria-valuemin={0} aria-valuemax={steps.length} aria-label="Setup progress"><div className="h-full bg-signal" style={{ width: `${(doneN / steps.length) * 100}%` }} /></div>
            <ul className="mt-3 grid gap-1 sm:grid-cols-2">{steps.map((s) => (
              <li key={s.label}><Link href={s.href} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted"><span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-full border ${s.done ? "border-accent bg-accent text-background" : "border-foreground/40"}`}>{s.done && <Glyph name="check" size={12} />}</span><span className={s.done ? "text-muted-foreground line-through" : ""}>{s.label}</span><span className="sr-only">{s.done ? " (done)" : ""}</span></Link></li>))}</ul>
          </Card>
        )}
        {schema ? <ChangeCards key={`cc:${w.version}`} schema={schema} measures={dataset?.measures} version={w.version} /> : <Skeleton className="h-28 w-full" />}
        {dash && schema ? <Dashboard key={`${schema.table}:${dataset?.id ?? "up"}`} title={dash.title} kpis={dash.kpis} charts={dash.charts} version={w.version} /> : <><Skeleton className="h-24 w-full" /><Skeleton className="h-64 w-full" /></>}
        <Card>
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Recent activity</h2><Link className="min-h-11 py-2.5 text-sm underline underline-offset-2" href="/app/activity/">All activity</Link></div>
          <ul className="mt-2 divide-y divide-border">{w.activity.slice(0, 5).map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm"><span className="min-w-0 [overflow-wrap:anywhere]"><strong className="font-medium">{a.actor.split(" ")[0]}</strong> · {a.target}</span><span className="kicker shrink-0">{ago(a.at)}</span></li>))}</ul>
        </Card>
      </div>
    </>
  );
}
