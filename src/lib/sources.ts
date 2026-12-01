// Which tables and columns an answer touched, found by matching the SQL against the loaded schemas. Also the rows those tables hold.
import type { Schema } from "./nlsql";
export type SourceInfo = { tables: { table: string; columns: string[]; rows: number }[]; unknown: number; rowsScanned: number };

const stripStrings = (sql: string) => sql.replace(/'(?:[^']|'')*'/g, " ");
export function extractSources(sql: string, schemas: Schema[]): SourceInfo {
  const body = stripStrings(sql);
  const words = new Set<string>();
  for (const m of body.matchAll(/"([^"]+)"|([A-Za-z_][A-Za-z0-9_]*)/g)) words.add((m[1] ?? m[2]).toLowerCase());
  const tables: SourceInfo["tables"] = [];
  const known = new Set<string>();
  for (const s of schemas) {
    if (!words.has(s.table.toLowerCase())) continue;
    const cols = s.columns.filter((c) => words.has(c.name.toLowerCase())).map((c) => c.name);
    cols.forEach((c) => known.add(c.toLowerCase()));
    tables.push({ table: s.table, columns: cols, rows: s.rowCount });
    known.add(s.table.toLowerCase());
  }
  // Identifiers that are not keywords/functions/aliases are hard to tell apart reliably; count only bare words right after "." or inside a SELECT list that match nothing and are not defined by AS.
  const aliases = new Set([...body.matchAll(/\bas\s+"?([A-Za-z_][A-Za-z0-9_]*)"?/gi)].map((m) => m[1].toLowerCase()));
  const dotted = [...body.matchAll(/\b[A-Za-z_][A-Za-z0-9_]*\.("?)([A-Za-z_][A-Za-z0-9_]*)\1/g)].map((m) => m[2].toLowerCase());
  const unknown = dotted.filter((w) => !known.has(w) && !aliases.has(w)).length;
  return { tables, unknown, rowsScanned: tables.reduce((a, t) => a + t.rows, 0) };
}
