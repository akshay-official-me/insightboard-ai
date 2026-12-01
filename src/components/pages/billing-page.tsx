"use client";
/* eslint-disable react-hooks/purity -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useMemo, useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Modal, PageHeader } from "@/components/kit/primitives";
import { useWorkspace } from "@/lib/workspace";
import type { Prefs } from "@/lib/seed";
import { PLANS } from "@/lib/plans";

const INVOICES = [["INV-2026-011", "1 Nov 2026", "$79.00"], ["INV-2026-010", "1 Oct 2026", "$79.00"], ["INV-2026-009", "1 Sep 2026", "$79.00"]];
const Meter = ({ label, used, max }: { label: string; used: number; max: number }) => { const p = Math.min(100, Math.round((100 * used) / max)); return (
  <div><div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono text-xs tabular-nums">{used.toLocaleString("en")} / {max.toLocaleString("en")}</span></div>
    <div className="mt-1 h-2 overflow-hidden rounded bg-muted" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={max}><div className={`h-full ${p > 85 ? "bg-signal" : "bg-accent"}`} style={{ width: `${p}%` }} /></div>{p > 85 && <p className="mt-1 text-xs text-signal">▲ {p}% used. Upgrade before you hit the limit.</p>}</div>); };

export function BillingPage() {
  const w = useWorkspace();
  const [pick, setPick] = useState<Prefs["plan"] | null>(null);
  const plan = PLANS.find((p) => p.id === w.prefs.plan) ?? PLANS[2];
  const u = useMemo(() => { const since = Date.now() - 30 * 864e5; const l = w.activity.filter((a) => a.at > since && (a.kind === "question" || a.kind === "sql")); return { q: l.length, ai: l.filter((a) => a.source === "ai").length }; }, [w.activity]);
  return (
    <>
      <PageHeader title="Usage & billing" lede="Demo pricing for illustration. No payment method exists here and nothing is ever charged." />
      <div className="space-y-6">
        <Card><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="kicker">Current plan</p><p className="font-display text-3xl font-semibold">{plan.id} <span className="text-base font-normal text-muted-foreground">{plan.price}/seat/month · demo</span></p></div><Badge>Sample · not billed</Badge></div>
          <div className="mt-4 grid gap-4 md:grid-cols-3"><Meter label="Queries, last 30 days" used={u.q} max={plan.queries} /><Meter label="AI-written queries" used={u.ai} max={plan.ai} /><Meter label="Seats" used={w.members.length} max={plan.seats} /></div></Card>
        <section aria-labelledby="plans-h"><h2 id="plans-h" className="mb-3 text-lg font-semibold">Plans</h2>
          <ul className="grid gap-4 md:grid-cols-3">{PLANS.map((p) => (
            <li key={p.id}><Card className={`h-full ${p.id === plan.id ? "!border-t-signal" : ""}`}><div className="flex items-center justify-between"><h3 className="font-display text-xl font-semibold">{p.id}</h3>{p.id === plan.id && <Badge>Current</Badge>}</div>
              <p className="mt-1 font-display text-3xl font-semibold">{p.price}<span className="text-sm font-normal text-muted-foreground"> /seat/mo</span></p><p className="text-xs text-muted-foreground">{p.blurb}</p>
              <ul className="mt-3 space-y-1 text-sm">{p.feats.map((f) => <li key={f}>✓ {f}</li>)}</ul>
              <Button className="mt-4 w-full" variant={p.id === plan.id ? "outline" : "primary"} disabled={p.id === plan.id} onClick={() => setPick(p.id)}>{p.id === plan.id ? "Your plan" : PLANS.indexOf(p) > PLANS.indexOf(plan) ? `Upgrade to ${p.id}` : `Switch to ${p.id}`}</Button></Card></li>))}</ul></section>
        <Card><h2 className="text-lg font-semibold">Invoices</h2><p className="text-xs text-muted-foreground">Sample invoices, for layout only.</p>
          <table className="mt-2 w-full text-left text-sm"><caption className="sr-only">Sample invoices</caption><thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-1 font-medium">Invoice</th><th scope="col" className="font-medium">Date</th><th scope="col" className="text-right font-medium">Amount</th></tr></thead>
            <tbody>{INVOICES.map(([n, d, a]) => <tr key={n} className="border-t border-border"><td className="py-2 font-mono text-xs">{n}</td><td>{d}</td><td className="text-right tabular-nums">{a}</td></tr>)}</tbody></table></Card>
      </div>
      <Modal open={!!pick} onClose={() => setPick(null)} title={`Switch to ${pick}`}>
        <p className="text-sm">This changes the plan label and the limits shown on this page. <strong>No payment is taken</strong> because this demo has no billing system.</p>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setPick(null)}>Cancel</Button><Button onClick={() => { if (pick) { w.setPrefs({ ...w.prefs, plan: pick }); w.log("settings", `Switched plan to ${pick}`); w.toast(`Plan set to ${pick} (demo, not billed).`); } setPick(null); }}>Confirm</Button></div>
      </Modal>
    </>
  );
}
