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
        <h2 className="text-2xl">What changed, and why</h2>
        <Badge>Computed from your data, not AI-written</Badge>
      </div>
      {!state ? <p className="mt-2 text-sm text-muted-foreground" role="status">Looking for changes in {schema.table}…</p>
        : "error" in state ? <p role="alert" className="mt-2 text-sm">Could not compute changes: {state.error}</p>
        : state.cards.length === 0 ? <p className="mt-2 text-sm text-muted-foreground" data-testid="change-empty">{hasTime ? "Not enough history: this needs at least two months of dates and a numeric column to compare." : "No date column found, so there is nothing to compare over time."}</p>
        : (
          <>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {state.cards.map((c) => (
                <li key={c.measure} className="lift grid min-w-0 grid-cols-[2rem_1fr] gap-x-2 py-3 text-sm">
                  <span aria-hidden className={`font-mono text-lg leading-snug ${c.direction === "down" ? "text-signal" : "text-accent"}`}>{ARROW[c.direction]}</span>
                  <div className="min-w-0">
                    <p className="text-base font-bold leading-snug [overflow-wrap:anywhere]">{c.headline}</p>
                    <p className="mt-0.5 text-muted-foreground [overflow-wrap:anywhere]">{c.detail} <span className="whitespace-nowrap font-mono text-xs">{c.previous} → {c.current}</span></p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Latest month vs the month before. The contributor is the segment that moved the total most; it shows where the change sits, not proof of cause.</p>
          </>
        )}
    </Card>
  );
}
