// "What changed and why": plain arithmetic on the loaded table, computed locally in DuckDB. No AI, no network, no generated prose beyond templates.
// "Why" is attribution, not causation: it names the segment that contributed most to the change between the two latest months.
import type { Schema } from "./nlsql";

export type Measure = { label: string; expr: string; fmt?: "money" | "pct" | "int" };
export type ChangeCard = {
  measure: string; headline: string; detail: string; direction: "up" | "down" | "flat";
  current: string; previous: string; driver?: { dimension: string; value: string; share: number };
};
export type Query = (sql: string) => Promise<{ columns: string[]; rows: unknown[][] }>;

const q = (id: string) => `"${id.replace(/"/g, '""')}"`;
const DATE_TYPE = /^(DATE|TIMESTAMP)/i;
const NUM_TYPE = /INT|DOUBLE|FLOAT|DECIMAL|REAL|NUMERIC|HUGEINT/i;
const NOT_ADDITIVE = /(^|_)(id|price|rate|pct|percent|ratio|avg|average|mean|score|index|zip|year|age)(_|$)|id$/i;
const MONTH = /^\d{4}-\d{2}-\d{2}$/;

export const timeColumn = (s: Schema) => s.columns.find((c) => DATE_TYPE.test(c.type))?.name;

/** Measures to track: the dataset's own definitions when given, else up to 3 additive numeric columns (ids, prices and rates are skipped). */
export function pickMeasures(s: Schema, own?: Measure[]): Measure[] {
  if (own?.length) return own;
  return s.columns.filter((c) => NUM_TYPE.test(c.type) && !NOT_ADDITIVE.test(c.name)).slice(0, 3).map((c) => ({ label: c.name.replace(/_/g, " "), expr: q(c.name) }));
}

const compact = (n: number, digits = 2) => new Intl.NumberFormat("en-US", { notation: Math.abs(n) >= 1e6 ? "compact" : "standard", maximumFractionDigits: Math.abs(n) >= 1e6 ? 2 : Math.abs(n) >= 100 ? 0 : digits }).format(n);
export const fmtNum = (n: number, f?: Measure["fmt"]) => (f === "money" ? `${n < 0 ? "-" : ""}$${compact(Math.abs(n), 0)}` : f === "pct" ? `${compact(n)}%` : compact(n));
/** "2025-12-01" -> "Dec 2025". */
export const monthName = (iso: string) => new Date(`${iso.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Pure text for one measure, given the two latest monthly totals. */
export function describeChange(m: Measure, curM: string, prevM: string, cur: number, prev: number, driver?: ChangeCard["driver"]): ChangeCard {
  const delta = cur - prev;
  const direction = delta === 0 ? "flat" : delta > 0 ? "up" : "down";
  const p = prev === 0 ? null : (delta / Math.abs(prev)) * 100;
  const verb = direction === "flat" ? "was flat" : direction === "up" ? "rose" : "fell";
  const size = direction === "flat" ? "" : ` ${p === null ? "" : `${compact(Math.abs(p))}% `}(${delta > 0 ? "+" : "-"}${fmtNum(Math.abs(delta), m.fmt)})`;
  return {
    measure: m.label, direction, current: fmtNum(cur, m.fmt), previous: fmtNum(prev, m.fmt), driver,
    headline: `${cap(m.label)} ${verb}${size} in ${monthName(curM)} vs ${monthName(prevM)}`,
    detail: driver
      ? `Biggest contributor: the ${driver.value} ${driver.dimension.replace(/_/g, " ")}, about ${Math.min(999, Math.round(driver.share * 100))}% of the change.`
      : delta === 0 ? "No change between the two months." : "No single segment stands out.",
  };
}

/** Up to 4 text columns with 2 to 12 distinct values: good segments to attribute a change to. */
async function pickDimensions(s: Schema, query: Query): Promise<string[]> {
  const out: string[] = [];
  for (const c of s.columns.filter((c) => /VARCHAR|TEXT|STRING/i.test(c.type)).slice(0, 6)) {
    const n = Number((await query(`SELECT COUNT(DISTINCT ${q(c.name)}) FROM ${q(s.table)}`)).rows[0][0]);
    if (n >= 2 && n <= 12) out.push(c.name);
    if (out.length === 4) break;
  }
  return out;
}

/** Latest month vs the month before it, for each measure, plus the segment that explains most of the change. */
export async function computeChanges(s: Schema, query: Query, own?: Measure[]): Promise<ChangeCard[]> {
  const tc = timeColumn(s);
  if (!tc) return [];
  const t = q(s.table), month = `CAST(date_trunc('month', ${q(tc)}) AS DATE)`;
  const cards: ChangeCard[] = [];
  const dims = await pickDimensions(s, query);
  for (const m of pickMeasures(s, own).slice(0, 3)) {
    const two = (await query(`SELECT strftime(${month}, '%Y-%m-%d'), SUM(${m.expr}) FROM ${t} WHERE ${q(tc)} IS NOT NULL GROUP BY 1 ORDER BY 1 DESC LIMIT 2`)).rows;
    if (two.length < 2) continue;
    const [curM, prevM] = [String(two[0][0]), String(two[1][0])];
    const [cur, prev] = [Number(two[0][1]), Number(two[1][1])];
    if (!MONTH.test(curM) || !MONTH.test(prevM) || !Number.isFinite(cur) || !Number.isFinite(prev)) continue;
    const delta = cur - prev;
    let driver: ChangeCard["driver"];
    if (delta !== 0) {
      for (const d of dims) {
        const r = (await query(`SELECT ${q(d)}, SUM(CASE WHEN ${month} = DATE '${curM}' THEN ${m.expr} ELSE 0 END) - SUM(CASE WHEN ${month} = DATE '${prevM}' THEN ${m.expr} ELSE 0 END) AS d FROM ${t} WHERE ${q(d)} IS NOT NULL GROUP BY 1`)).rows;
        const best = r.map((x) => ({ v: String(x[0]), d: Number(x[1]) })).filter((x) => Number.isFinite(x.d) && Math.sign(x.d) === Math.sign(delta)).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
        const share = best ? best.d / delta : 0;
        if (best && share > 0 && (!driver || share > driver.share)) driver = { dimension: d, value: best.v, share };
      }
    }
    cards.push(describeChange(m, curM, prevM, cur, prev, driver));
  }
  return cards;
}
