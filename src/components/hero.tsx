import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DemoButton } from "@/components/demo-button";

type Row = Record<string, string>;
/** The bundled sample CSV, read when the site is built, so no number on this page is invented. */
function sample(): Row[] {
  const [head, ...lines] = readFileSync(join(process.cwd(), "public", "sample-sales.csv"), "utf8").trim().split(/\r?\n/);
  const cols = head.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i], v])));
}
function totals(rows: Row[], key: (r: Row) => string, value: (r: Row) => number) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + value(r));
  return [...m].map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v);
}
const int = (v: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v);
const money = (v: number) => `$${int(v)}`;
const month = (iso: string) => new Date(`${iso}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function entries() {
  const rows = sample();
  const revenue = (r: Row) => Number(r.units) * Number(r.unit_price);
  const region = totals(rows, (r) => r.region, revenue);
  const months = totals(rows, (r) => r.order_date.slice(0, 7), revenue).slice(0, 3);
  const product = totals(rows, (r) => r.product, (r) => Number(r.units)).slice(0, 4);
  return [
    { q: "Which region earns the most revenue?", mark: region[0].name, tail: ` has the highest revenue: ${money(region[0].v)}.`, bars: region, fmt: money, sql: "SELECT region, SUM(units * unit_price) AS revenue\nFROM sales GROUP BY region ORDER BY revenue DESC" },
    { q: "Which 3 months were the best?", mark: month(months[0].name), tail: ` was the best month: ${money(months[0].v)}.`, bars: months.map((x) => ({ name: month(x.name), v: x.v })), fmt: money, sql: "SELECT strftime(order_date, '%Y-%m') AS month, SUM(units * unit_price) AS revenue\nFROM sales GROUP BY month ORDER BY revenue DESC LIMIT 3" },
    { q: "What sold the most units?", mark: product[0].name, tail: ` leads with ${int(product[0].v)} units.`, bars: product, fmt: int, sql: "SELECT product, SUM(units) AS units_sold\nFROM sales GROUP BY product ORDER BY units_sold DESC LIMIT 4" },
  ];
}

/** The landing page opens as a written notebook page: the pitch, then real questions with their answers. */
export function Hero() {
  return (
    <section aria-labelledby="hero-h" className="print:hidden">
      <h1 id="hero-h" className="lift pt-6 text-[clamp(2.9rem,10.5vw,8rem)] leading-[0.92] tracking-[-0.05em] sm:pt-12">Ask the numbers.<br />Keep the <span className="hl">answer.</span></h1>
      <div className="mt-8 flex flex-col gap-5 border-t-2 border-foreground pt-5 md:flex-row md:items-start md:justify-between">
        <p className="max-w-xl text-lg leading-relaxed">A notebook for questions about your data. Type one in plain English and get a sentence, the chart behind it and the exact SQL, computed in your browser.</p>
        <DemoButton className="shrink-0 self-start" />
      </div>
      <div className="mt-10">
        {entries().map((e, n) => (
          <details key={e.q} name="sample-page" open={n === 0} className="group border-b border-border">
            <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[2.5rem_1fr_1.5rem] items-baseline gap-x-2 py-4 sm:grid-cols-[4rem_1fr_2rem] [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="font-mono text-sm text-signal">[{n + 1}]</span>
              <span className="min-w-0"><span className="block font-mono text-xs text-muted-foreground">{e.q}</span><span className="mt-1 block text-xl font-bold leading-snug tracking-tight sm:text-3xl">{e.mark}{e.tail}</span></span>
              <span aria-hidden="true" className="justify-self-end font-mono text-xl group-open:rotate-45">+</span>
            </summary>
            <div className="grid gap-6 pb-6 pl-12 sm:pl-[4.5rem] lg:grid-cols-[1.4fr_1fr]">
              <ul className="space-y-2">{e.bars.map((b, i) => (
                <li key={b.name} className="text-sm"><span className="flex justify-between gap-3"><span>{b.name}</span><span className="font-mono text-xs">{e.fmt(b.v)}</span></span>
                  <span aria-hidden="true" className="mt-1 block h-2.5"><span className={`bar-x block h-full ${i === 0 ? "bg-signal" : "bg-primary"}`} style={{ width: `${(b.v / e.bars[0].v) * 100}%` }} /></span></li>))}</ul>
              <pre className="self-start whitespace-pre-wrap rounded-lg bg-muted p-3 text-[11px] leading-relaxed">{e.sql}</pre>
            </div>
          </details>
        ))}
        <p className="kicker mt-3">Computed when this page was built, from the bundled synthetic sales sample</p>
      </div>
    </section>
  );
}
