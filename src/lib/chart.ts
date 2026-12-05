// Picks a sensible chart for a result set: line for a date x, bar for a category x, none otherwise.
export type ChartSpec = { type: "bar" | "line" | "area"; x: number; y: number };

const isNum = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const isDateLike = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}(-\d{2})?/.test(v);

export function suggestChart(columns: string[], rows: unknown[][]): ChartSpec | null {
  if (rows.length < 2 || columns.length < 2) return null;
  const sample = rows[0];
  const y = columns.findIndex((_, i) => i > 0 && isNum(sample[i]));
  if (y < 0 || isNum(sample[0])) return null;
  return { type: isDateLike(sample[0]) ? "line" : "bar", x: 0, y };
}

/** Short axis text for an ISO month or day: "Jan 25" or "6 Jan". */
export function axisLabel(iso: string): string {
  const day = iso.length >= 10 && iso.slice(8, 10) !== "01";
  const d = new Date(`${iso.slice(0, 7)}-${iso.length >= 10 ? iso.slice(8, 10) : "01"}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return day ? d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }) : `${d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })} ${iso.slice(2, 4)}`;
}

/** Rows to plot (capped) as label/value pairs. */
export function chartPoints(spec: ChartSpec, rows: unknown[][], max = 30): { label: string; value: number }[] {
  return rows.slice(0, max).map((r) => ({ label: String(r[spec.x] ?? ""), value: Number(r[spec.y]) || 0 }));
}

/** Chart types that make sense for a result (the suggested one first). */
export function chartChoices(spec: ChartSpec | null): ChartSpec["type"][] {
  if (!spec) return [];
  return spec.type === "bar" ? ["bar", "line", "area"] : spec.type === "line" ? ["line", "area", "bar"] : ["area", "line", "bar"];
}
