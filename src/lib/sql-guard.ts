// Allow-list guard for model-written SQL. The query runs in an in-browser DuckDB over the user's own CSV, but the
// model's output (and a prompt-injected CSV) is untrusted. Accepted: ONE read-only SELECT/WITH statement that
// (1) uses only vetted scalar/aggregate/window functions (quoted or not), so no table functions (read_csv, glob,
// generate_series, duckdb_settings...), no getenv, no repeat/lpad blow-ups, (2) reads only the loaded tables and
// CTEs (no schema-qualified or system tables), (3) uses no DDL/DML/pragma-style keywords.
const FORBIDDEN_KEYWORDS = new Set([
  "insert", "update", "delete", "drop", "create", "alter", "attach", "detach", "copy", "pragma", "install", "load",
  "call", "export", "import", "set", "reset", "truncate", "merge", "vacuum", "checkpoint", "begin", "commit",
  "rollback", "use", "execute", "prepare", "force", "recursive", "summarize", "describe", "show", "explain", "table", "unnest", "lateral",
]);

const ALLOWED_FUNCS = new Set([
  // aggregates
  "count", "sum", "avg", "mean", "min", "max", "median", "mode", "stddev", "stddev_samp", "stddev_pop", "variance", "var_samp", "var_pop",
  "first", "last", "any_value", "string_agg", "group_concat", "array_agg", "approx_count_distinct", "quantile_cont", "quantile_disc", "quantile",
  "arg_min", "arg_max", "corr", "covar_samp", "covar_pop", "bool_and", "bool_or", "sum_no_overflow", "product", "entropy", "skewness", "kurtosis",
  // window
  "row_number", "rank", "dense_rank", "ntile", "lag", "lead", "first_value", "last_value", "nth_value", "percent_rank", "cume_dist",
  // math
  "round", "floor", "ceil", "ceiling", "abs", "sqrt", "pow", "power", "ln", "log", "log10", "log2", "exp", "sign", "greatest", "least", "mod", "trunc", "random_never",
  // null / cast
  "coalesce", "nullif", "ifnull", "cast", "try_cast", "if",
  // strings (no repeat / lpad / rpad: unbounded output)
  "lower", "upper", "length", "len", "strlen", "trim", "ltrim", "rtrim", "substr", "substring", "replace", "concat", "concat_ws", "left", "right",
  "contains", "starts_with", "ends_with", "split_part", "reverse", "initcap", "regexp_matches", "regexp_replace", "regexp_extract",
  // dates
  "date_trunc", "date_part", "date_diff", "datediff", "date_add", "date_sub", "year", "month", "day", "dayofweek", "dayofyear", "dayname", "monthname",
  "week", "quarter", "hour", "minute", "second", "strftime", "strptime", "make_date", "extract", "today", "now", "epoch", "last_day", "age",
  // star expressions
  "columns",
  // type names that take (n,m)
  "decimal", "numeric", "varchar", "char", "timestamp", "time", "float", "double", "integer", "bigint", "date",
]);

// Words after which "(" is SQL syntax, not a function call.
const PAREN_OK = new Set([
  "in", "over", "as", "from", "join", "where", "on", "and", "or", "not", "exists", "select", "by", "when", "then", "else", "case", "between", "using",
  "filter", "group", "having", "union", "intersect", "except", "all", "distinct", "limit", "offset", "materialized", "within", "like", "ilike", "is",
  "any", "some", "rows", "exclude", "with", "recursive", "values", "interval", "end", "asc", "desc", "nulls", "first_never", "cross", "inner", "left_never",
]);
const SYSTEM_PREFIX = /^(duckdb_|pragma_|information_schema|pg_|sqlite_)/i;

// Anything else ($ dollar-quoting, backslash escapes, backtick, @, #, control chars...) is rejected outright.
const OP_CHARS = "(),.;*+-/%=<>!|:[]^&~?";
const MAX_TABLE_ITEMS = 4;
type Tok = { t: "id" | "qid" | "str" | "num" | "op"; v: string };

/** Tokenise; comments dropped; string contents discarded; quoted identifiers keep their name. */
export function tokenize(sql: string): Tok[] {
  if (sql.includes("\\")) throw new Error("Backslashes are not allowed.");
  const out: Tok[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i], n = sql[i + 1];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "-" && n === "-") { while (i < sql.length && sql[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") { const e = sql.indexOf("*/", i + 2); if (e < 0) throw new Error("Unterminated comment"); i = e + 2; continue; }
    if (c === "\\" || c === "$" || c === "`") throw new Error(`Character "${c}" is not allowed.`);
    if (c === "'" || c === '"') {
      if (c === "'" && /^[eExXbBrR]$/.test(sql[i - 1] ?? "") && !/[A-Za-z0-9_]/.test(sql[i - 2] ?? " ")) throw new Error("Prefixed string literals are not allowed.");
      let j = i + 1, v = "";
      for (;;) {
        if (j >= sql.length) throw new Error("Unterminated quoted text");
        if (sql[j] === c) { if (sql[j + 1] === c) { v += c; j += 2; continue; } break; }
        v += sql[j++];
      }
      out.push({ t: c === "'" ? "str" : "qid", v: c === "'" ? "" : v });
      i = j + 1; continue;
    }
    const num = /^(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(sql.slice(i));
    if (num) { out.push({ t: "num", v: num[0] }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(sql.slice(i));
    if (id) { out.push({ t: "id", v: id[0].toLowerCase() }); i += id[0].length; continue; }
    if (!OP_CHARS.includes(c)) throw new Error(`Character "${c}" is not allowed.`);
    out.push({ t: "op", v: c }); i++;
  }
  return out;
}

export type GuardResult = { ok: true; sql: string } | { ok: false; reason: string };
const fail = (reason: string): GuardResult => ({ ok: false, reason });

/** `tables`: names of the loaded tables; when given, FROM/JOIN may only reference these (or CTEs). */
export function guardSQL(input: string, tables?: string[]): GuardResult {
  const raw = input.trim().replace(/;+\s*$/, "").trim();
  if (!raw) return fail("Empty query.");
  let toks: Tok[];
  try { toks = tokenize(raw); } catch (e) { return fail((e as Error).message); }
  if (toks.some((t) => t.t === "op" && t.v === ";")) return fail("Only one statement is allowed.");
  const first = toks[0];
  if (!first || first.t !== "id" || !["select", "with", "from"].includes(first.v)) return fail("Only SELECT queries are allowed.");
  const allowedTables = tables ? new Set(tables.map((t) => t.toLowerCase())) : null;
  const ctes = new Set<string>();
  for (let i = 0; i < toks.length - 1; i++) {
    const t = toks[i];
    if ((t.t === "id" || t.t === "qid") && toks[i + 1].v === "as" && toks[i + 2]?.v === "(") ctes.add(t.v.toLowerCase());
  }
  const fromMode: boolean[] = [false];
  let depth = 0, tableItems = 0;
  const CLAUSE_END = new Set(["select", "where", "group", "having", "order", "limit", "offset", "qualify", "union", "intersect", "except", "window", "on", "using"]);
  const checkTable = (n: Tok | undefined, after: Tok | undefined): GuardResult | null => {
    if (!n) return fail("Incomplete query.");
    if (n.t === "str") return fail("Reading files directly is not allowed.");
    if (n.t === "op") return null;
    if (after?.v === ".") return fail("Schema-qualified tables are not allowed.");
    if (after?.v === "(") return null;
    if (allowedTables && !allowedTables.has(n.v.toLowerCase()) && !ctes.has(n.v.toLowerCase())) return fail(`Unknown table "${n.v}". Use ${[...allowedTables].join(", ")}.`);
    return null;
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], nx = toks[i + 1], name = t.v.toLowerCase();
    if (t.t === "id" && FORBIDDEN_KEYWORDS.has(name)) return fail(`Keyword "${name.toUpperCase()}" is not allowed (read-only).`);
    if ((t.t === "id" || t.t === "qid") && SYSTEM_PREFIX.test(name)) return fail(`"${t.v}" is a system object and is not allowed.`);
    if ((t.t === "id" || t.t === "qid") && nx && nx.t === "op" && nx.v === "(") {
      if (t.t === "id" && PAREN_OK.has(name)) continue;
      if (!ALLOWED_FUNCS.has(name)) return fail(`Function "${t.v}" is not allowed. Only standard aggregate, math, string and date functions can be used.`);
    }
    if (t.t === "op" && t.v === "(") { depth++; fromMode[depth] = false; }
    else if (t.t === "op" && t.v === ")") { depth = Math.max(0, depth - 1); }
    else if (t.t === "id" && CLAUSE_END.has(name)) fromMode[depth] = false;
    else if (t.t === "id" && (name === "from" || name === "join")) {
      fromMode[depth] = true;
      if (++tableItems > MAX_TABLE_ITEMS) return fail(`Too many tables/joins (max ${MAX_TABLE_ITEMS}).`);
      const r = checkTable(nx, toks[i + 2]); if (r) return r;
    } else if (t.t === "op" && t.v === "," && fromMode[depth]) {
      if (++tableItems > MAX_TABLE_ITEMS) return fail(`Too many tables/joins (max ${MAX_TABLE_ITEMS}).`);
      const r = checkTable(nx, toks[i + 2]); if (r) return r;
    }
  }
  return { ok: true, sql: raw };
}

/** Wrap with a hard row cap so a runaway query cannot flood the page. */
export function withRowLimit(sql: string, limit = 1000): string {
  return `SELECT * FROM (${sql}) AS _q LIMIT ${limit}`;
}
