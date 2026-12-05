"use client";
import { useEffect, useState } from "react";
import { Card, Badge } from "@/components/kit/ui";
import { computeChanges, timeColumn, type ChangeCard, type Measure } from "@/lib/changes";
import { runInternal } from "@/lib/duck";
import type { Schema } from "@/lib/nlsql";

const ARROW = { up: "▲", down: "▼", flat: "■" } as const;

/** "What changed and why" cards, computed locally in DuckDB when a dataset loads. Labelled as computed: nothing here is AI-written. */
export function ChangeCards({ schema, measures, version }: { schema: Schema; measures?: Measure[]; version: string }) {
  const [state, setState] = useState<{ cards: ChangeCard[] } | { error: string } | null>(null);
  useEffect(() => {
    let live = true;
    computeChanges(schema, runInternal, measures)
      .then((cards) => live && setState({ cards }))
      .catch((e) => live && setState({ error: (e as Error).message }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  const hasTime = !!timeColumn(schema);
  return (
    <Card data-testid="change-cards" className="print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">What changed, and why</h2>
        <Badge>Computed from your data, not AI-written</Badge>
      </div>
      {!state ? <p className="mt-2 text-sm text-muted-foreground" role="status">Looking for changes in {schema.table}…</p>
        : "error" in state ? <p role="alert" className="mt-2 text-sm">Could not compute changes: {state.error}</p>
        : state.cards.length === 0 ? <p className="mt-2 text-sm text-muted-foreground" data-testid="change-empty">{hasTime ? "Not enough history: this needs at least two months of dates and a numeric column to compare." : "No date column found, so there is nothing to compare over time."}</p>
        : (
          <>
            <ul className={`mt-3 grid gap-3 ${state.cards.length === 1 ? "" : state.cards.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
              {state.cards.map((c) => (
                <li key={c.measure} className="min-w-0 rounded-lg border border-border p-3 text-sm">
                  <p className="font-medium [overflow-wrap:anywhere]"><span aria-hidden className={c.direction === "up" ? "text-accent" : c.direction === "down" ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}>{ARROW[c.direction]} </span>{c.headline}</p>
                  <p className="mt-1 text-muted-foreground [overflow-wrap:anywhere]">{c.detail}</p>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">{c.previous} → {c.current}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Latest month vs the month before. The contributor is the segment that moved the total most; it shows where the change sits, not proof of cause.</p>
          </>
        )}
    </Card>
  );
}
