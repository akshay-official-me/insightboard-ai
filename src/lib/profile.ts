// Data profiling: per-column type, nulls, distinct values, range and outliers. SQL is built from the schema only.
import { runInternal } from "./duck";
import type { Schema } from "./nlsql";

export type ColumnProfile = { name: string; type: string; nulls: number; distinct: number; min: string; max: string; mean?: number; outliers?: number };
const q = (id: string) => `"${id.replace(/"/g, '""')}"`;
export const isNumericType = (t: string) => /INT|DOUBLE|FLOAT|DECIMAL|REAL|NUMERIC|HUGEINT/i.test(t);

export async function profileTable(s: Schema): Promise<ColumnProfile[]> {
  const t = q(s.table);
  const out: ColumnProfile[] = [];
  for (const c of s.columns) {
    const col = q(c.name);
    const num = isNumericType(c.type);
    const base = (await runInternal(`SELECT COUNT(*) - COUNT(${col}), COUNT(DISTINCT ${col}), CAST(MIN(${col}) AS VARCHAR), CAST(MAX(${col}) AS VARCHAR)${num ? `, AVG(${col}), quantile_cont(${col}, 0.25), quantile_cont(${col}, 0.75)` : ""} FROM ${t}`)).rows[0];
    const p: ColumnProfile = { name: c.name, type: c.type, nulls: Number(base[0]), distinct: Number(base[1]), min: String(base[2] ?? ""), max: String(base[3] ?? "") };
    if (num && base[4] !== null) {
      p.mean = Number(base[4]);
      const q1 = Number(base[5]), q3 = Number(base[6]), iqr = q3 - q1;
      const o = await runInternal(`SELECT COUNT(*) FROM ${t} WHERE ${col} < ${q1 - 1.5 * iqr} OR ${col} > ${q3 + 1.5 * iqr}`);
      p.outliers = Number(o.rows[0][0]);
    }
    out.push(p);
  }
  return out;
}
