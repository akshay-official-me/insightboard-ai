// Picks a sensible chart for a result set: line for a date x, bar for a category x, none otherwise.
export type ChartSpec = { type: "bar" | "line" | "area"; x: number; y: number };

const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const isDateLike = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}(-\d{2})?/.test(v);

/** True when the x values are dates that do not run forward in time (a ranking such as "best months"), so a line would mislead. */
export function isRankedDates(labels: string[]): boolean {
  return labels.length > 1 && labels.every((l) => isDateLike(l)) && labels.some((l, i) => i > 0 && l < labels[i - 1]);
}

/** Money columns get a currency sign wherever their values are printed. */
export function isMoney(column: string): boolean {
  return /revenue|mrr|spend|cost|price|amount|order_value/i.test(column) && !/pct|percent|rate|share|units|count/i.test(column);
}

export function suggestChart(columns: string[], rows: unknown[][]): ChartSpec | null {
  if (rows.length < 2 || columns.length < 2) return null;
  const sample = rows[0];
  const y = columns.findIndex((_, i) => i > 0 && isNum(sample[i]));
  if (y < 0 || isNum(sample[0])) return null;
  return { type: isDateLike(sample[0]) && !isRankedDates(rows.map((r) => String(r[0]))) ? "line" : "bar", x: 0, y };
}

/** Short axis text for an ISO month or day: "Jan" or "6 Jan". The chart prints the year on its own line. */
export function axisLabel(iso: string): string {
  const day = iso.length >= 10 && iso.slice(8, 10) !== "01";
  const d = new Date(`${iso.slice(0, 7)}-${iso.length >= 10 ? iso.slice(8, 10) : "01"}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return day ? d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }) : d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
}

/** Round axis ticks (1, 2, 2.5 or 5 times a power of ten) that cover min..max. */
export function niceTicks(min: number, max: number, count = 4, whole = false): number[] {
  const raw = (max - min || 1) / count, pow = 10 ** Math.floor(Math.log10(raw));
  let step = pow * ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw * 0.999) ?? 10);
  if (whole) step = Math.max(1, Math.ceil(step));
  const out: number[] = [];
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step - 1e-9); i++) out.push(Number((i * step).toPrecision(12)));
  return out.length > 1 ? out : [0, step];
}

/** "11-19" (month and day only) -> "19 Nov". */
export function shortDay(md: string): string {
  const d = new Date(`2000-${md}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? md : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** Rows to plot (capped) as label/value pairs. */
export function chartPoints(spec: ChartSpec, rows: unknown[][], max = 30): { label: string; value: number }[] {
  return rows.slice(0, max).map((r) => ({ label: String(r[spec.x] ?? ""), value: Number(r[spec.y]) || 0 }));
}

/** Chart types that make sense for a result (the suggested one first). */
export function chartChoices(spec: ChartSpec | null, ranked = false): ChartSpec["type"][] {
  if (!spec) return [];
  if (ranked) return ["bar"];
  return spec.type === "bar" ? ["bar", "line", "area"] : spec.type === "line" ? ["line", "area", "bar"] : ["area", "line", "bar"];
}
