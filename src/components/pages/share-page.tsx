"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { ErrorBox, Skeleton } from "@/components/kit/primitives";
import { PinnedBoard } from "@/components/mini-dashboard";
import { decodeBoard, type Board } from "@/lib/board";
import { DATASETS } from "@/lib/datasets";
import { useWorkspace } from "@/lib/workspace";

/** Read-only public view of a shared board: the link holds titles and SQL only; data is the bundled sample, queried in this tab. */
export function SharePage() {
  const w = useWorkspace();
  const [board, setBoard] = useState<Board | null | undefined>(undefined);
  useEffect(() => {
    const b = decodeBoard(window.location.hash);
    const ds = b && DATASETS.find((d) => d.id === b.dataset);
    if (!b || !ds || !b.pins.length) { setBoard(null); return; }
    setBoard(b); void w.loadDataset(ds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ds = board && DATASETS.find((d) => d.id === board.dataset);
  const ready = ds && w.schemas.some((s) => s.table === ds.table);
  return (
    <>
      <header className="border-b-2 border-foreground/80"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3"><Link href="/" className="flex min-h-11 items-center gap-2"><Logo /><span className="font-display text-lg font-semibold">InsightBoard</span></Link><div className="flex items-center gap-2"><Link href="/signin/" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Open the demo workspace</Link><ThemeToggle /></div></div></header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <p className="kicker">Shared dashboard · read-only</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">{ds ? ds.label : "Shared dashboard"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Charts are computed in your browser by DuckDB from the sample data. The link carries chart titles and SQL, never data.</p>
        <div className="mt-6">
          {board === undefined && <Skeleton className="h-64 w-full" />}
          {board === null && <ErrorBox>This share link is empty or damaged. Ask the sender to copy it again.</ErrorBox>}
          {board && !ready && !w.error && <div role="status" className="space-y-3"><p className="text-sm text-muted-foreground">{w.status || "Loading the sample data…"}</p><Skeleton className="h-64 w-full" /></div>}
          {w.error && <ErrorBox>{w.error}</ErrorBox>}
          {board && ready && <PinnedBoard pins={board.pins} version={w.version} />}
        </div>
      </main>
    </>
  );
}
