"use client";
import { useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Empty, Modal, PageHeader, ago, inputCls } from "@/components/kit/primitives";
import { breaches, type AlertRule } from "@/lib/alerts";
import { DATASETS } from "@/lib/datasets";
import { runSQL } from "@/lib/duck";
import { useWorkspace } from "@/lib/workspace";

const fmtV = (n: number | undefined, f: AlertRule["fmt"]) => (n === undefined ? "not checked yet" : f === "money" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n) : f === "pct" ? `${n}%` : new Intl.NumberFormat("en").format(n));
const METRICS = DATASETS.flatMap((d) => d.kpis.map((k) => ({ key: `${d.id}:${k.label}`, label: `${d.label}: ${k.label}`, table: d.table, sql: k.sql, fmt: (k.fmt ?? "int") as AlertRule["fmt"], ds: d })));

export function WatchlistPage() {
  const w = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [metric, setMetric] = useState(METRICS[0].key);
  const [op, setOp] = useState<"<" | ">">("<");
  const [thr, setThr] = useState("");
  const [name, setName] = useState("");
  const setRule = (id: string, p: Partial<AlertRule>) => w.setAlerts(w.alerts.map((a) => (a.id === id ? { ...a, ...p } : a)));
  const check = async () => {
    setBusy(true);
    try {
      let next = w.alerts;
      for (const r of w.alerts.filter((a) => a.enabled)) {
        const ds = DATASETS.find((d) => d.table === r.table);
        if (ds && !w.schemas.some((s) => s.table === r.table)) await w.loadDataset(ds);
        try {
          const res = await runSQL(r.sql); const v = Number(res.rows[0]?.[0]);
          if (!Number.isFinite(v)) continue;
          const firing = breaches(r, v);
          if (firing && !r.firing) w.notify(`Alert: ${r.name}`, `Now ${fmtV(v, r.fmt)} (limit ${r.op} ${fmtV(r.threshold, r.fmt)}).`, "/app/watchlist/");
          next = next.map((a) => (a.id === r.id ? { ...a, lastValue: v, lastAt: Date.now(), firing } : a));
        } catch (e) { w.toast(`“${r.name}” could not run: ${(e as Error).message}`, "error"); }
      }
      w.setAlerts(next); w.log("alert", "Ran all metric checks"); w.toast("Checks finished.");
    } finally { setBusy(false); }
  };
  const create = () => {
    const m = METRICS.find((x) => x.key === metric); const t = Number(thr);
    if (!m || !Number.isFinite(t) || thr.trim() === "") return;
    const rule: AlertRule = { id: `a${Date.now().toString(36)}`, name: name.trim() || `${m.label} ${op === "<" ? "falls below" : "rises above"} ${t}`, table: m.table, sql: m.sql, op, threshold: t, fmt: m.fmt, enabled: true };
    w.setAlerts([rule, ...w.alerts]); w.log("alert", `Created alert “${rule.name}”`); w.toast("Alert created."); setOpen(false); setName(""); setThr("");
  };
  const firing = w.alerts.filter((a) => a.firing).length;
  return (
    <>
      <PageHeader title="Watchlist" lede="Metric alerts evaluated in your browser against the data you have loaded. Nothing is sent anywhere." actions={<>
        <Button variant="outline" onClick={() => void check()} disabled={busy || !w.alerts.some((a) => a.enabled)}><Glyph name="refresh" size={16} />{busy ? "Checking…" : "Run checks now"}</Button>
        <Button onClick={() => setOpen(true)}><Glyph name="plus" size={16} />New alert</Button></>} />
      <p className="mb-4 text-sm" role="status">{firing ? <strong className="text-signal">▲ {firing} alert{firing === 1 ? " is" : "s are"} firing.</strong> : "No alert is firing."} <span className="text-muted-foreground">Demo note: email and Slack delivery are shown in Settings but not sent; breaches reach the bell above.</span></p>
      {w.alerts.length === 0 ? <Empty title="No alerts yet" body="Pick a metric and a limit. We tell you the moment it crosses." action={<Button onClick={() => setOpen(true)}>Create an alert</Button>} /> : (
        <ul className="grid gap-3 md:grid-cols-2" data-testid="alerts">{w.alerts.map((a) => (
          <li key={a.id}><Card className={a.firing ? "!border-t-signal" : ""}>
            <div className="flex items-start justify-between gap-2"><h2 className="text-base font-semibold [overflow-wrap:anywhere]">{a.name}</h2>
              <label className="inline-flex min-h-11 shrink-0 items-center gap-2 text-xs"><input type="checkbox" className="h-5 w-5" checked={a.enabled} onChange={(e) => { setRule(a.id, { enabled: e.target.checked, ...(e.target.checked ? {} : { firing: false }) }); w.log("alert", `${e.target.checked ? "Enabled" : "Paused"} alert “${a.name}”`); }} />On</label></div>
            <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{fmtV(a.lastValue, a.fmt)}</p>
            <p className="text-xs text-muted-foreground">Fires when {a.op === "<" ? "below" : "above"} {fmtV(a.threshold, a.fmt)} · table <span className="font-mono">{a.table}</span>{a.lastAt ? ` · checked ${ago(a.lastAt)}` : ""}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">{a.firing ? <Badge className="!border-signal !text-signal">▲ Firing</Badge> : a.lastValue !== undefined ? <Badge>● OK</Badge> : <Badge>Not checked</Badge>}{!a.enabled && <Badge>Paused</Badge>}
              <Button variant="ghost" className="ml-auto !px-2" aria-label={`Delete alert ${a.name}`} onClick={() => { const prev = w.alerts; w.setAlerts(w.alerts.filter((x) => x.id !== a.id)); w.toast("Alert deleted.", "ok", () => w.setAlerts(prev)); }}><Glyph name="trash" size={16} /></Button></div>
          </Card></li>))}</ul>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New metric alert">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); create(); }}>
          <div><label htmlFor="am" className="kicker">Metric</label><select id="am" value={metric} onChange={(e) => setMetric(e.target.value)} className={`${inputCls} mt-1 w-full`}>{METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></div>
          <div className="flex gap-2"><div className="flex-1"><label htmlFor="ao" className="kicker">Fires when</label><select id="ao" value={op} onChange={(e) => setOp(e.target.value as "<" | ">")} className={`${inputCls} mt-1 w-full`}><option value="<">falls below</option><option value=">">rises above</option></select></div>
            <div className="flex-1"><label htmlFor="at" className="kicker">Limit</label><input id="at" inputMode="decimal" value={thr} onChange={(e) => setThr(e.target.value)} className={`${inputCls} mt-1 w-full`} required /></div></div>
          <div><label htmlFor="an" className="kicker">Name (optional)</label><input id="an" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={`${inputCls} mt-1 w-full`} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={!thr.trim() || !Number.isFinite(Number(thr))}>Create alert</Button></div>
        </form>
      </Modal>
    </>
  );
}
