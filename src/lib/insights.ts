// Plain-English read-out of a result, computed locally (no AI, no network). Used by "Explain this chart".
const fmt = (v: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(v);

export function explainResult(columns: string[], rows: unknown[][]): string[] {
  if (rows.length === 0) return ["The query returned no rows."];
  const yi = columns.findIndex((_, i) => i > 0 && typeof rows[0][i] === "number");
  if (yi < 0) return [`${rows.length} rows with ${columns.length} columns; there is no numeric column to summarise.`];
  const pts = rows.map((r) => ({ label: String(r[0] ?? ""), v: Number(r[yi]) })).filter((p) => Number.isFinite(p.v));
  if (pts.length === 0) return ["No numeric values to summarise."];
  const name = columns[yi].replace(/_/g, " ");
  const out: string[] = [];
  const hi = pts.reduce((a, b) => (b.v > a.v ? b : a)), lo = pts.reduce((a, b) => (b.v < a.v ? b : a));
  const total = pts.reduce((s, p) => s + p.v, 0);
  const isTime = /^\d{4}-\d{2}/.test(pts[0].label);
  out.push(`The highest ${name} is ${fmt(hi.v)} (${hi.label}) and the lowest is ${fmt(lo.v)} (${lo.label}).`);
  if (isTime && pts.length > 1) {
    const first = pts[0], last = pts[pts.length - 1];
    const change = first.v !== 0 ? ((last.v - first.v) / Math.abs(first.v)) * 100 : null;
    out.push(`From ${first.label} to ${last.label}, ${name} went from ${fmt(first.v)} to ${fmt(last.v)}${change === null ? "" : ` (${change >= 0 ? "up" : "down"} ${fmt(Math.abs(change))}%)`}.`);
  } else if (pts.length > 1 && total > 0 && pts.every((p) => p.v >= 0)) {
    out.push(`${hi.label} makes up ${fmt((hi.v / total) * 100)}% of the total ${fmt(total)} across ${pts.length} groups.`);
    if (lo.v > 0) out.push(`The top group is ${fmt(hi.v / lo.v)}x the smallest.`);
  }
  return out;
}
