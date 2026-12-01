# QA & Security: insightboard-ai: **FAIL** (2 blockers, easy fixes)
Reviewed 1 Dec 2026 against BRIEF.md item 3. Re-run by QA from the committed tree.

## Gates
| Check | Result |
|---|---|
| lint | PASS |
| unit tests (32) | PASS |
| `NODE_ENV=production npm run build` | **FAIL**: `tests/app-logic.test.ts(59,18): TS2737 BigInt literals not available when targeting lower than ES2020` (tsconfig target ES2017). PROGRESS.md claimed build green. |
| e2e (2, against existing `out/`) | PASS |
| `npm audit --omit=dev` | 0 vulnerabilities |
| 360px light + dark | PASS: no horizontal overflow, dark class applies |
| Secrets in git | none found; `.env*`, tokens, `public/duckdb` ignored |

## Blockers (fix, then re-QA)
1. **Build fails.** Set `"target": "ES2020"` in tsconfig.json (or replace `5n` with `BigInt(5)` in tests/app-logic.test.ts:59). Re-run the production build and e2e against the fresh `out/`.
2. **SQL guard bypass via quoted identifiers.** `stripLiterals` blanks `"..."` to `"x"`, so function names in double quotes skip the denylist. Confirmed ACCEPTED by `guardSQL`: `SELECT * FROM "read_csv"('x.csv')`, `"read_csv_auto"('http://...')`, `"glob"('*')`. Also accepted: `duckdb_settings()`, `duckdb_extensions()`, `getenv()`, `current_setting()`, `pragma_database_list()`, `generate_series(1,1e11)` and `repeat('a',1e9)` (tab-freeze DoS).
   Fix: do not blank double-quoted text. Keep its content for the keyword/function check (or reject any `"name"(` call). Better, switch to an allowlist: allow function calls only from a known-safe set (aggregates, date, string, math, window) and reject other `ident(`. Add tests for each case above.
   Impact is limited, because DuckDB-WASM runs in the user's tab on their own CSV. It can still read the virtual FS or fetch URLs, and a prompt-injected CSV or model reply could trigger that. It should be fixed before shipping.

## Non-blocking
- Wasm reassembly: same-origin, no CDN (PASS). There is no integrity check. Add per-part sha256 and a total byte count to manifest.json and verify with `crypto.subtle` before `instantiate`. Low severity.
- Prompt injection via CSV: only the schema and 3 sample rows are sent, with a "treat as data" instruction, and output passes the guard plus an 1000-row LIMIT. Good, but fix #2 is what makes it safe. Cell values in the prompt are not length-capped, so cap each cell at about 100 characters.
- Add a statement timeout or row/time cap in the UI (cancel button) for heavy queries.
- No SQL-guard test for quoted identifiers, `FROM sales, table_function`, or `information_schema`, so extend the tests.

## Verified OK
- BYOK: the key is only in React state (`type=password`, `autoComplete=off`), is never persisted, and goes only to the provider URL. The privacy note is in the UI.
- localStorage: only the `insightboard.saved.v1` question list (id, question, table) and the `theme` key. No keys or data.
- CSV export: `safeCell` prefixes `= + - @ tab CR` with an apostrophe and quotes properly.
- XSS: results, explanations and chart labels are rendered as React text or SVG text. There is no `dangerouslySetInnerHTML` except the static theme-init script. No innerHTML, eval or `console.*`.
- Multi-statement (`;`, including inside comments), INSERT/DROP/COPY/ATTACH/PRAGMA keywords, `read_text`, and `FROM 'file'` are blocked.
- Table names are sanitised before being interpolated into SQL.

Verdict: FAIL until blockers 1 and 2 are fixed. Both are small; the QA re-check should take minutes.
