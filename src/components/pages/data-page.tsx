"use client";
import { useEffect, useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { IconUpload } from "@/components/kit/icons";
import { ErrorBox, PageHeader } from "@/components/kit/primitives";
import { ProfilePanel } from "@/components/profile-panel";
import { DATASETS } from "@/lib/datasets";
import { useWorkspace } from "@/lib/workspace";

export function DataPage() {
  const w = useWorkspace();
  const [prof, setProf] = useState("");
  const [drag, setDrag] = useState(false);
  useEffect(() => { void w.ensureData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.ready]);
  const clip = (s: string, n = 40) => (s.length > n ? `${s.slice(0, n)}…` : s);
  return (
    <>
      <PageHeader title="Datasets" lede="Sample data to explore, or your own CSV files. Files are read and queried in this browser tab and never uploaded." />
      <div className="space-y-6">
        <Card>
          <h2 className="text-lg font-semibold">Add your own data</h2>
          <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void w.addFiles(e.dataTransfer.files); }}
            className={`mt-3 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm focus-within:ring-2 focus-within:ring-primary ${drag ? "border-signal bg-muted" : "border-foreground/30 hover:bg-muted"}`}>
            <IconUpload width={28} height={28} /><span className="font-medium">Drop CSV files here, or choose files</span><span className="text-xs text-muted-foreground">Up to 50 MB each. Upload several to join them in SQL. With your own AI key only column names and 3 sample rows per table leave your browser.</span>
            <input type="file" multiple accept=".csv,text/csv" className="sr-only" aria-label="Upload CSV file" onChange={(e) => { void w.addFiles(e.target.files); e.target.value = ""; }} />
          </label>
          {w.status && <p role="status" className="mt-2 text-sm text-muted-foreground">{w.status}</p>}
          {w.error && <div className="mt-2"><ErrorBox>{w.error}</ErrorBox></div>}
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Sample datasets</h2>
          <p className="text-xs text-muted-foreground">Synthetic data, generated for this demo. Each has recorded questions and a dashboard.</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-3">{DATASETS.map((d) => {
            const on = w.schemas.some((s) => s.table === d.table && w.builtin.includes(s.table));
            return (<li key={d.id} className="flex flex-col rounded-lg border border-border p-3"><p className="font-display text-base font-semibold">{d.label}</p><p className="mt-1 flex-1 text-xs text-muted-foreground">{d.description}</p>
              <div className="mt-3 flex items-center gap-2">{on ? <Badge>● Loaded</Badge> : null}<Button variant={on ? "outline" : "primary"} className="ml-auto !px-3 text-xs" onClick={() => { void w.loadDataset(d).then((s) => { if (s) { w.log("dataset", `Loaded ${d.label} sample`, { table: d.table }); w.toast(`${d.label} is ready.`); } }); }}>{on ? "Make active" : "Load"}</Button></div></li>); })}</ul>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Loaded tables</h2>
          {w.schemas.length === 0 ? <p className="mt-2 text-sm text-muted-foreground" role="status">{w.status || "Starting the in-browser engine…"}</p> : (
            <ul className="mt-2 divide-y divide-border">{w.schemas.map((s) => (
              <li key={s.table} className="py-3"><div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm font-semibold">{s.table}</p><span className="text-xs text-muted-foreground">{s.rowCount.toLocaleString("en")} rows · {s.columns.length} columns</span>{s.table === w.schema?.table && <Badge>Active</Badge>}
                <span className="ml-auto flex gap-2">{s.table !== w.schema?.table && <Button variant="outline" className="!px-3 text-xs" onClick={() => w.setActive(s.table)}>Make active</Button>}
                  <Button variant="outline" className="!px-3 text-xs" aria-expanded={prof === s.table} onClick={() => setProf(prof === s.table ? "" : s.table)}>{prof === s.table ? "Hide profile" : "Profile"}</Button>
                  <Button variant="outline" className="!px-3 text-xs" aria-label={`Remove table ${s.table}`} onClick={() => { void w.removeTable(s.table); w.log("dataset", `Removed table ${s.table}`); w.toast(`${s.table} removed.`); }}><Glyph name="trash" size={14} /></Button></span></div>
                <p className="mt-2 flex flex-wrap gap-1.5">{s.columns.map((c) => <Badge key={c.name} title={c.name} className="max-w-full break-all">{clip(c.name)} · {c.type.toLowerCase()}</Badge>)}</p>
                {prof === s.table && <div className="mt-3"><ProfilePanel schema={s} /></div>}</li>))}</ul>)}
        </Card>
      </div>
    </>
  );
}
