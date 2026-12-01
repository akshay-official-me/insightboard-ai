"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Empty, ErrorBox, PageHeader, Skeleton } from "@/components/kit/primitives";
import { EmptyArt } from "@/components/kit/icons";
import { PinnedBoard } from "@/components/mini-dashboard";
import { encodeBoard } from "@/lib/board";
import { DATASETS } from "@/lib/datasets";
import { useWorkspace } from "@/lib/workspace";

export function DashboardsPage() {
  const w = useWorkspace();
  const [url, setUrl] = useState("");
  const [date, setDate] = useState("");
  const { board } = w;
  const ds = DATASETS.find((d) => d.id === board.dataset);
  const custom = board.dataset.startsWith("custom:") ? board.dataset.slice(7) : "";
  const ready = board.pins.length > 0 && (ds ? w.schemas.some((s) => s.table === ds.table) : !!custom && w.schemas.some((s) => s.table === custom));
  useEffect(() => { setDate(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })); }, []);
  useEffect(() => { if (w.ready && ds && !w.schemas.some((s) => s.table === ds.table) && board.pins.length && !w.engineStarted) void w.loadDataset(ds); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.ready, board.dataset]);
  const share = async () => {
    const u = `${window.location.origin}/share/#b=${encodeBoard(board)}`;
    setUrl(u); w.log("share", `Created share link for ${ds?.label ?? "board"}`);
    try { await navigator.clipboard.writeText(u); w.toast("Share link copied. Anyone with it can view these charts."); } catch { w.toast("Copy the link shown below.", "info"); }
  };
  return (
    <>
      <PageHeader title="Dashboards" lede="Charts you pinned from Ask. They re-run live on your data every time you open the page." actions={<>
        {board.pins.length > 0 && ds && <Button variant="outline" onClick={() => void share()}><Glyph name="share" size={16} />Share link</Button>}
        {ready && <Button variant="outline" onClick={() => { w.log("export", "Printed dashboard report"); window.print(); }}><Glyph name="download" size={16} />Print / PDF</Button>}
        <Link href="/app/ask/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"><Glyph name="plus" size={16} />Add chart</Link></>} />
      <Card data-testid="my-dashboard" className="print:border-0 print:p-0 print:shadow-none">
        <div className="hidden print:block" data-testid="print-header">
          <p className="text-2xl font-bold">InsightBoard report: {ds ? ds.label : custom}</p>
          <p className="mt-1 text-xs">{board.pins.length} pinned chart{board.pins.length === 1 ? "" : "s"} · {date ? `${date} · ` : ""}Charts computed locally from the loaded data with DuckDB; no AI wrote any number.</p>
        </div>
        <h2 className="text-lg font-semibold print:hidden">{ds ? `${ds.label} board` : custom ? `Board on ${custom}` : "Your board"} <span className="font-mono text-xs font-normal text-muted-foreground">{board.pins.length}/12 charts</span></h2>
        {board.pins.length === 0 ? <div className="mt-3"><Empty art={<EmptyArt className="w-40" />} title="Nothing pinned yet" body="Run a question, then choose Pin. Your chart lands here, ready to share or print." action={<Link href="/app/ask/" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Ask a question</Link>} /></div>
          : ready ? <div className="mt-3"><PinnedBoard pins={board.pins} version={w.version} onRemove={(id) => { const prev = board; w.unpin(id); w.toast("Chart removed.", "ok", () => w.setBoard(prev)); }} /></div>
          : w.error ? <div className="mt-3"><ErrorBox onRetry={ds ? () => void w.loadDataset(ds) : undefined}>{w.error}</ErrorBox></div>
          : <div className="mt-3 space-y-3" role="status"><p className="text-sm text-muted-foreground">{board.pins.length} pinned chart{board.pins.length === 1 ? "" : "s"} need the {ds ? ds.label : custom} data. {ds ? <Button variant="outline" onClick={() => void w.loadDataset(ds)}>Load it</Button> : <Link className="underline" href="/app/data/">Upload that CSV again on Datasets.</Link>}</p><Skeleton className="h-48 w-full" /></div>}
        {url && <div className="mt-3 print:hidden"><label className="text-xs text-muted-foreground" htmlFor="share">Anyone opening this link sees these charts on the same sample data. It holds only titles and SQL, no data.</label><input id="share" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3 text-xs" /></div>}
      </Card>
    </>
  );
}
