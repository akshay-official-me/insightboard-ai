import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DemoButton } from "@/components/demo-button";
import { IconLock, IconSpark, IconUpload } from "@/components/kit/icons";

/** Revenue per region, computed from the bundled sample CSV when the site is built, so the picture never invents a number. */
function regionRevenue(): { region: string; revenue: number }[] {
  const [head, ...lines] = readFileSync(join(process.cwd(), "public", "sample-sales.csv"), "utf8").trim().split(/\r?\n/);
  const col = (n: string) => head.split(",").indexOf(n);
  const totals = new Map<string, number>();
  for (const l of lines) { const c = l.split(","); totals.set(c[col("region")], (totals.get(c[col("region")]) ?? 0) + Number(c[col("units")]) * Number(c[col("unit_price")])); }
  return [...totals].map(([region, revenue]) => ({ region, revenue })).sort((a, b) => b.revenue - a.revenue);
}
const money = (v: number) => `$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v)}`;

function NotebookArt() {
  const rows = regionRevenue();
  const top = rows[0];
  return (
    <figure className="relative min-w-0" aria-label={`Preview of an answer on the sample data: ${top.region} has the highest revenue, ${money(top.revenue)}`}>
      <div aria-hidden="true" className="cell absolute inset-0 translate-x-2 translate-y-2 rotate-[1.6deg]" />
      <div className="cell ruled relative py-5 pl-14 pr-4 sm:pl-16 sm:pr-6">
        <span aria-hidden="true" className="absolute left-3 top-6 font-mono text-sm text-signal">[1]</span>
        <p className="text-sm text-muted-foreground">Which region earns the most revenue?</p>
        <p className="mt-2 text-2xl font-bold leading-snug tracking-tight sm:text-3xl"><span className="hl">{top.region}</span> has the highest revenue: {money(top.revenue)}.</p>
        <ul className="mt-5 space-y-2.5">{rows.map((r, i) => (
          <li key={r.region} className="grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-2 text-sm">
            <span>{r.region}</span>
            <span aria-hidden="true" className="h-5"><span className={`bar-x block h-full rounded-r ${i === 0 ? "bg-signal" : "bg-primary"}`} style={{ width: `${(r.revenue / top.revenue) * 100}%`, animationDelay: `${250 + i * 110}ms` }} /></span>
            <span className="text-right font-mono text-xs">{money(r.revenue)}</span>
          </li>))}</ul>
        <pre className="mt-5 whitespace-pre-wrap rounded-lg bg-muted p-3 text-[11px] leading-relaxed">SELECT region, SUM(units * unit_price) AS revenue{"\n"}FROM sales GROUP BY region ORDER BY revenue DESC</pre>
        <figcaption className="kicker mt-3">Preview · computed from the bundled synthetic sample</figcaption>
      </div>
    </figure>
  );
}

const FACTS = [
  { icon: IconUpload, k: "No upload", v: "your CSV is queried inside the tab" },
  { icon: IconLock, k: "Read-only", v: "SQL guard on every query" },
  { icon: IconSpark, k: "DuckDB", v: "runs the numbers, never the AI" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-h" className="mb-8 pt-4 print:hidden sm:pt-10">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="min-w-0">
          <p className="kicker lift">A notebook for questions about your data</p>
          <h1 id="hero-h" className="lift mt-4 text-5xl leading-[0.98] tracking-[-0.04em] sm:text-7xl">Ask the numbers. Keep the <span className="hl">answer.</span></h1>
          <p className="lift mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">Type a question in plain English. You get one clear sentence, the chart behind it and the exact SQL, all computed in your browser with DuckDB.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3"><DemoButton /><a href="#features" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4">Read the contents</a></div>
        </div>
        <NotebookArt />
      </div>
      <ul className="mt-14 grid gap-5 sm:grid-cols-3">
        {FACTS.map(({ icon: I, k, v }) => (
          <li key={k} className="flex items-start gap-3 border-t-2 border-foreground pt-3"><I className="mt-0.5 shrink-0 text-signal" /><p className="text-sm"><span className="block text-lg font-bold">{k}</span><span className="text-muted-foreground">{v}</span></p></li>
        ))}
      </ul>
    </section>
  );
}
