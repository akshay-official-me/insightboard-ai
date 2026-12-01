# QA & Security: insightboard-ai: **FAIL** (re-QA of main 411f52a; 2 blockers remain)
Re-reviewed 1 Dec 2026. The previous blockers (ES2020 build, quoted-identifier bypass) are fixed. The new allow-list guard still has bypasses.

## Gates (clean `.next` and `out`)
| Check | Result |
|---|---|
| lint | PASS |
| unit tests | PASS (60) |
| `NODE_ENV=production npm run build` | PASS |
| e2e | PASS (3) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| 360px light/dark | PASS (checked in round 1, no overflow) |

## Blockers
1. **Guard bypass via DuckDB dollar-quoted strings (`$$...$$`).** The tokenizer only knows `'...'` and `"..."`. Run in real DuckDB-WASM through the BYOK path with a mocked model reply, all ACCEPTED and EXECUTED:
   - `SELECT count(*) AS n FROM $$sales.csv$$` -> 288 (file read via replacement scan)
   - `SELECT count(*) AS n FROM $$http://localhost:4173/sample-sales.csv$$` -> 288 (network fetch)
   - `SELECT $$'$$, (SELECT count(*) FROM read_csv('sales.csv')) AS n, $$'$$` -> 288. `$$'$$` desynchronises the tokenizer, so a forbidden table function runs despite the allow-list.
   Also accepted (guard-level): `SELECT * FROM sales, 'x.csv'` and `FROM sales, $$x.csv$$`. The comma-join form only failed in DuckDB because `sales` was ambiguous, so `FROM other_table, 'file'` is exposed.
   Fix: (a) reject any `$` character outside identifiers (so no `$$`, `$tag$` or `$1`), and also reject `\` and backtick; (b) check every FROM/JOIN/comma-separated table item, not just the token after FROM/JOIN: a string literal in table position is never allowed; (c) reject the query if the quote-state at the end of tokenizing is odd or any unrecognised op char appears. Add tests for all the cases above plus `E'..'`.
2. **Resource-bomb queries are accepted and the 15 s timeout does not recover the app.** `SELECT count(*) FROM sales a, sales b, sales c, sales d, sales e, sales f` (288^6 rows) is accepted. After 80 s the UI still showed no error and the Ask button could not be clicked again, so the tab was stuck and a safe query afterwards never ran. `conn.cancelSent()` plus `Promise.race` is not enough in WASM. The same happened with a recursive CTE.
   Fix: run DuckDB in a worker you can `terminate()`: on timeout terminate the worker, drop `dbPromise`, and re-instantiate and reload the CSV (keep the CSV text in memory), then show the error. Also cap joins: reject queries with more than 3 comma/JOIN table items and reject `RECURSIVE`, or set DuckDB `SET max_expression_depth` or `SET memory_limit='512MB'` at connection start, which is an internal statement the guard does not see.

## Non-blocking
- `PAREN_OK` includes `from`, `join`, `in` etc. Fine, but `any_value`, `columns(` and type names like `date(` are accepted as functions. Low risk.
- `regexp_*` with a user-supplied pattern is allowed, so catastrophic backtracking is possible. DuckDB uses RE2, so it is linear, which is fine.
- `FROM sales POSITIONAL JOIN sales` accepted. Harmless.

## Verified OK
- Rejected as expected: multi-statement (including `;` in comments), INSERT/DROP/COPY/ATTACH/PRAGMA, quoted-name functions (`"read_csv"(...)`), `duckdb_*`/`information_schema`/`pg_`/`sqlite_` objects, `main.sales`, LATERAL, UNNEST, `range`/`generate_series`, `repeat`, `getenv`, unicode full-width lookalikes, comments between name and `(`.
- Wasm integrity check, 100-char prompt cell cap and BYOK key handling (state only, password field) re-checked in code. localStorage holds only saved questions and the theme.

Verdict: **FAIL** until blockers 1 and 2 are fixed, then re-QA (about 10 min).
