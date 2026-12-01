// Auto-dashboard for an uploaded table: a few KPIs and up to 3 charts picked from the column types.
import type { DashChart, Kpi } from "./datasets";
import type { Schema } from "./nlsql";
import { isNumericType } from "./profile";

const q = (id: string) => `"${id.replace(/"/g, '""')}"`;
const idLike = (n: string) => /(^|_)id$|^id$|uuid|index/i.test(n);

export function buildAutoDashboard(s: Schema): { kpis: Kpi[]; charts: DashChart[] } {
  const t = q(s.table);
  const nums = s.columns.filter((c) => isNumericType(c.type) && !idLike(c.name));
  const dates = s.columns.filter((c) => /DATE|TIMESTAMP/i.test(c.type));
  const cats = s.columns.filter((c) => /VARCHAR/i.test(c.type) && !idLike(c.name));
  const kpis: Kpi[] = [{ label: "Rows", sql: `SELECT COUNT(*) FROM ${t}`, fmt: "int" }];
  for (const n of nums.slice(0, 2)) kpis.push({ label: `Total ${n.name}`, sql: `SELECT ROUND(SUM(${q(n.name)}), 2) FROM ${t}` }, { label: `Average ${n.name}`, sql: `SELECT ROUND(AVG(${q(n.name)}), 2) FROM ${t}` });
  const charts: DashChart[] = [];
  const m = nums[0];
  if (m) {
    if (dates[0]) charts.push({ title: `${m.name} over time`, type: "area", sql: `SELECT strftime(date_trunc('month', CAST(${q(dates[0].name)} AS DATE)), '%Y-%m') AS month, ROUND(SUM(${q(m.name)}), 2) AS ${q(m.name)} FROM ${t} GROUP BY month ORDER BY month` });
    for (const c of cats.slice(0, dates[0] ? 2 : 3)) charts.push({ title: `${m.name} by ${c.name}`, type: "bar", sql: `SELECT ${q(c.name)}, ROUND(SUM(${q(m.name)}), 2) AS ${q(m.name)} FROM ${t} GROUP BY ${q(c.name)} ORDER BY ${q(m.name)} DESC LIMIT 10` });
  } else {
    for (const c of cats.slice(0, 3)) charts.push({ title: `Rows by ${c.name}`, type: "bar", sql: `SELECT ${q(c.name)}, COUNT(*) AS rows FROM ${t} GROUP BY ${q(c.name)} ORDER BY rows DESC LIMIT 10` });
  }
  return { kpis: kpis.slice(0, 5), charts };
}
