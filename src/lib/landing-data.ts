import { readFileSync } from "node:fs";
import { join } from "node:path";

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
const list = (x: string[]) => `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`;
const month = (iso: string, style: "long" | "short" = "long") => new Date(`${iso}-01T00:00:00Z`).toLocaleDateString("en-US", { month: style, year: "numeric", timeZone: "UTC" });

export function entries() {
  const rows = sample();
  const revenue = (r: Row) => Number(r.units) * Number(r.unit_price);
  const region = totals(rows, (r) => r.region, revenue);
  const months = totals(rows, (r) => r.order_date.slice(0, 7), revenue).slice(0, 3);
  const product = totals(rows, (r) => r.product, (r) => Number(r.units)).slice(0, 4);
  return [
    { q: "Which region earns the most revenue?", mark: region[0].name, tail: ` has the highest revenue: ${money(region[0].v)}.`, bars: region, fmt: money, sql: "SELECT region, SUM(units * unit_price) AS revenue\nFROM sales GROUP BY region ORDER BY revenue DESC" },
    { q: "Which 3 months were the best?", mark: list(months.map((x) => month(x.name, "short"))), tail: ` were the best three, led by ${money(months[0].v)}.`, bars: months.map((x) => ({ name: month(x.name), v: x.v })), fmt: money, sql: "SELECT strftime(order_date, '%Y-%m') AS month, SUM(units * unit_price) AS revenue\nFROM sales GROUP BY month ORDER BY revenue DESC LIMIT 3" },
    { q: "What sold the most units?", mark: product[0].name, tail: ` leads with ${int(product[0].v)} units.`, bars: product, fmt: int, sql: "SELECT product, SUM(units) AS units_sold\nFROM sales GROUP BY product ORDER BY units_sold DESC LIMIT 4" },
  ].map(({ bars, fmt, ...e }) => ({ ...e, bars: bars.map((b) => ({ ...b, shown: fmt(b.v) })) }));
}
export type Entry = ReturnType<typeof entries>[number];

