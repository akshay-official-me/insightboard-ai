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

export type Headline = { lead: string; mark: string; tail: string };
/** One-sentence answer for the top of a result, computed from the rows. `mark` is the part to highlight. */
export function headline(columns: string[], rows: unknown[][], money = false): Headline {
  const cash = (column: string, v: number) => (money && /revenue|mrr|spend/i.test(column) && !/pct|percent|rate|share/i.test(column) ? `${v < 0 ? "-" : ""}$${fmt(Math.abs(v))}` : fmt(v));
  const say = (lead: string, mark: string, tail = ""): Headline => ({ lead, mark, tail });
  if (rows.length === 0) return say("", "No rows matched", " this question.");
  const nice = (c: string) => c.replace(/_/g, " ");
  const label = (v: unknown) => { const s = String(v ?? ""); const m = /^(\d{4})-(\d{2})(-\d{2})?$/.exec(s); if (!m || m[3]) return s; return new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }); };
  if (rows.length === 1 && columns.length === 1) return say(`${nice(columns[0])}: `, typeof rows[0][0] === "number" ? cash(columns[0], rows[0][0]) : String(rows[0][0] ?? "empty"));
  const yi = columns.findIndex((_, i) => i > 0 && typeof rows[0][i] === "number");
  if (yi < 0) return say("The query returned ", `${rows.length} row${rows.length === 1 ? "" : "s"}`, ".");
  const name = nice(columns[yi]);
  const pts = rows.map((r) => ({ l: r[0], v: Number(r[yi]) })).filter((p) => Number.isFinite(p.v));
  if (pts.length === 0) return say("", "No numeric values", " to summarise.");
  const first = pts[0], last = pts[pts.length - 1];
  const isTime = pts.every((p) => /^\d{4}-\d{2}/.test(String(p.l)));
  const ordered = isTime && pts.every((p, i) => i === 0 || String(pts[i - 1].l) <= String(p.l));
  if (ordered && pts.length > 1 && first.v !== 0 && columns.length === 2) {
    const ch = ((last.v - first.v) / Math.abs(first.v)) * 100;
    return say(`${name[0].toUpperCase()}${name.slice(1)} `, `${ch >= 0 ? "rose" : "fell"} ${fmt(Math.round(Math.abs(ch) * 10) / 10)}%`, `, from ${cash(columns[yi], first.v)} in ${label(first.l)} to ${cash(columns[yi], last.v)} in ${label(last.l)}.`);
  }
  // A short "top months" list was asked for as a list, so the sentence names every month in it.
  const ranked = isTime && !ordered && columns.length === 2 && pts.length > 1 && pts.length <= 6 && pts.every((p, i) => i === 0 || pts[i - 1].v >= p.v);
  if (ranked) {
    const names = pts.map((p) => label(p.l));
    return say("", `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`, ` had the highest ${name}: ${pts.map((p) => cash(columns[yi], p.v)).join(", ")}.`);
  }
  const hi = pts.reduce((a, b) => (b.v > a.v ? b : a));
  const who = columns.length > 2 && typeof rows[0][1] === "string" ? `${label(hi.l)}` : label(hi.l);
  return say("", who, ` has the highest ${name}: ${cash(columns[yi], hi.v)}.`);
}
