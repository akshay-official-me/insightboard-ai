"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/lib/workspace";
import { DATASETS } from "@/lib/datasets";

/** The one list of questions. A question keeps its number: it is its place in the dataset, not how recently it was asked. */
export function QuestionIndex({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const w = useWorkspace();
  const onAsk = path.startsWith("/app/ask");
  const asked = new Set(w.history.filter((h) => h.kind === "question").map((h) => h.text));
  return (
    <ol className="divide-y divide-dotted divide-border">{(w.dataset ?? DATASETS[0]).recorded.map((r, i) => (
      <li key={r.id}><Link href={`/app/ask/?q=${encodeURIComponent(r.question)}`} onClick={(e) => { onNavigate?.(); if (onAsk) { e.preventDefault(); window.dispatchEvent(new CustomEvent("ib:ask", { detail: r.question })); } }}
        className="group flex min-h-11 items-start gap-2.5 py-2.5 text-[13px] leading-snug hover:text-signal">
        <span aria-hidden="true" className="kicker w-5 shrink-0 text-signal">{String(i + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1">{r.question}</span>
        {asked.has(r.question) && <span className="kicker shrink-0" title="Asked before">✓<span className="sr-only"> asked before</span></span>}
      </Link></li>
    ))}</ol>
  );
}
