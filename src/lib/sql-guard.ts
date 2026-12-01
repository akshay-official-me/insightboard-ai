// Defence in depth for model-written SQL: only a single read-only SELECT/WITH statement is allowed.
// The query runs in an in-browser DuckDB over the user's own CSV, but the model's output is still untrusted.
const FORBIDDEN = [
  "insert", "update", "delete", "drop", "create", "alter", "attach", "detach", "copy", "pragma", "install", "load",
  "call", "export", "import", "set", "reset", "truncate", "replace", "merge", "vacuum", "checkpoint", "begin", "commit",
  "rollback", "use", "execute", "prepare", "force", "summarize",
];
const FORBIDDEN_FUNCS = ["read_csv", "read_csv_auto", "read_parquet", "read_json", "read_json_auto", "read_text", "read_blob", "glob", "parquet_scan", "csv_scan", "sniff_csv", "httpfs", "query", "query_table"];

/** Blank out comments and string/identifier literals so keyword checks cannot be fooled by them. */
export function stripLiterals(sql: string): string {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i], n = sql[i + 1];
    if (c === "-" && n === "-") { while (i < sql.length && sql[i] !== "\n") i++; out += " "; continue; }
    if (c === "/" && n === "*") { const e = sql.indexOf("*/", i + 2); if (e < 0) throw new Error("Unterminated comment"); i = e + 2; out += " "; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      for (;;) {
        if (j >= sql.length) throw new Error("Unterminated quoted text");
        if (sql[j] === c) { if (sql[j + 1] === c) { j += 2; continue; } break; }
        j++;
      }
      out += c === "'" ? "''" : '"x"';
      i = j + 1;
      continue;
    }
    out += c; i++;
  }
  return out;
}

export type GuardResult = { ok: true; sql: string } | { ok: false; reason: string };

export function guardSQL(input: string): GuardResult {
  const raw = input.trim().replace(/;+\s*$/, "").trim();
  if (!raw) return { ok: false, reason: "Empty query." };
  let clean: string;
  try { clean = stripLiterals(raw); } catch (e) { return { ok: false, reason: (e as Error).message }; }
  if (clean.includes(";")) return { ok: false, reason: "Only one statement is allowed." };
  const lower = clean.toLowerCase();
  if (!/^\s*(select|with|from)\b/.test(lower)) return { ok: false, reason: "Only SELECT queries are allowed." };
  const words = lower.match(/[a-z_][a-z0-9_]*/g) ?? [];
  for (const w of words) {
    if (FORBIDDEN.includes(w)) return { ok: false, reason: `Keyword "${w.toUpperCase()}" is not allowed (read-only).` };
    if (FORBIDDEN_FUNCS.includes(w)) return { ok: false, reason: `"${w}" is not allowed: queries may only read the loaded table.` };
  }
  if (/\bfrom\s+'/.test(lower) || /\bfrom\s+"x"\s*\./.test(lower)) return { ok: false, reason: "Reading files directly is not allowed." };
  return { ok: true, sql: raw };
}

/** Wrap with a hard row cap so a runaway query cannot flood the page. */
export function withRowLimit(sql: string, limit = 1000): string {
  return `SELECT * FROM (${sql}) AS _q LIMIT ${limit}`;
}
