import { DemoButton } from "@/components/demo-button";
import { IconLock, IconSpark, IconUpload } from "@/components/kit/icons";

const BARS = [34, 46, 41, 58, 52, 74, 66, 92];
/** Decorative, animated "answer" illustration: bars grow, the trend line draws, one bar is called out. */
function AnswerArt() {
  const W = 420, H = 220, L = 12, B = 24, step = (W - L * 2) / BARS.length;
  const pts = BARS.map((h, i) => `${L + i * step + step / 2},${H - B - h * 1.7}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Illustration: a bar chart growing month by month with the latest bar highlighted">
      <g stroke="var(--chart-grid)">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${L} ${H - B - i * 50}H${W - L}`} />)}</g>
      <path d={`M${L} ${H - B}H${W - L}`} stroke="var(--foreground)" strokeWidth="1.6" />
      {BARS.map((h, i) => (
        <rect key={i} className="bar-grow" style={{ animationDelay: `${i * 70}ms` }} x={L + i * step + step * 0.18} width={step * 0.64} y={H - B - h * 1.7} height={h * 1.7} fill={i === BARS.length - 1 ? "var(--signal)" : "var(--primary)"} opacity={i === BARS.length - 1 ? 1 : 0.88} />
      ))}
      <polyline className="line-draw" style={{ "--len": 520 } as React.CSSProperties} points={pts.join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <g className="rise rise-3" style={{ animationDelay: "900ms" }}>
        <rect x={L + 4} y={6} width={172} height={36} rx={3} fill="var(--card)" stroke="var(--foreground)" />
        <text x={L + 14} y={21} fontSize="9.5" letterSpacing="1.2" fill="var(--muted-foreground)" fontFamily="var(--f-code), monospace">REVENUE · LATEST</text>
        <text x={L + 14} y={36} fontSize="12.5" fontWeight="700" fill="var(--signal)" fontFamily="var(--f-code), monospace">+24% vs prior month</text>
      </g>
    </svg>
  );
}

const FACTS = [
  { icon: IconUpload, k: "0 bytes", v: "of your data leave the tab" },
  { icon: IconLock, k: "Read-only", v: "SQL guard on every query" },
  { icon: IconSpark, k: "DuckDB", v: "runs the numbers, never the AI" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-h" className="relative mb-8 print:hidden">
      <div className="graph-paper pointer-events-none absolute inset-x-0 -top-4 h-72" aria-hidden />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="kicker rise">Sample workspace · Harbourline Supply Co.</p>
          <h1 id="hero-h" className="rise rise-2 mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Ask the numbers.<br /><span className="italic text-signal">Get the answer,</span> the chart and the SQL.
          </h1>
          <p className="rise rise-3 mt-4 max-w-xl text-base text-muted-foreground">
            Drop in a CSV or open a sample set, type a question in plain English, and see exactly how the answer was computed. Everything runs in your browser with DuckDB, so there is no report queue and no upload.
          </p>
          <div className="rise rise-3 mt-6 flex flex-wrap items-center gap-3"><DemoButton /><a href="#features" className="inline-flex min-h-11 items-center rounded-lg border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted">See what is inside</a></div>
        </div>
        <div className="rise rise-3 rounded-lg border border-border bg-card p-3 sm:p-4"><AnswerArt /></div>
      </div>
      <ul className="relative mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
        {FACTS.map(({ icon: I, k, v }) => (
          <li key={k} className="flex items-center gap-3 bg-card px-4 py-3"><I className="shrink-0 text-signal" /><p className="text-sm"><span className="font-mono font-semibold">{k}</span> <span className="text-muted-foreground">{v}</span></p></li>
        ))}
      </ul>
    </section>
  );
}
