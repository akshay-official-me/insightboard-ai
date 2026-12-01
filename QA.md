# QA & Security: insightboard-ai: **PASS** (round 3, main 1ac5aae; no blockers, 4 non-blocking fixes)
History: round 1 FAIL (build, quoted-identifier bypass), round 2 FAIL (`$$` bypass, timeout never recovered). Both rounds' blockers are now fixed and verified. Re-reviewed 1 Dec 2026.

## Gates (clean `.next` and `out`)
lint PASS | unit tests PASS (83) | `NODE_ENV=production npm run build` PASS | e2e PASS (5, incl. timeout recovery and `$$` rejection) | `npm audit --omit=dev` 0 vulnerabilities.

## Guard attack results (40 more forms against `guardSQL(sql,["sales"])`, bypass candidates run in real DuckDB-WASM)
Rejected: `U&'..'`, `FROM (FROM 'f')`, `FROM "sales.csv"`, `sales.csv`, `$`/backslash/backtick, full-width unicode lookalikes, strings in FROM/JOIN/comma/NATURAL/UNION positions (incl. newline/tab separated), LATERAL, UNNEST, `list_transform`, `glob`, alias-as-function tricks, CTE shadowing a system table (`WITH duckdb_tables AS ...`, `WITH sales AS (SELECT * FROM duckdb_tables)`), >4 table items. No file read, URL fetch or table function got through.
Accepted but harmless: `FROM sales AS read_csv` (alias only), TABLESAMPLE, ASOF JOIN, `COLUMNS(lambda ...)`, `OFFSET`, huge `LIMIT` (the wrapper caps rows at 1000).

## Resource bombs (real DuckDB-WASM, BYOK path with mocked model reply)
- `count(*)` over a 4-way cross join: optimised, returns in 3 s. App fine.
- `string_agg(a.region||b.region, ',')` over a 3-way cross join (24M strings): **the browser tab crashes (out of memory) after about 13 s, before the 15 s timeout**. Reload fixes it; nothing is persisted but saved questions. The slow-query timeout recovery itself is verified by the e2e test.

## Judgement on the remaining gaps
- No `enable_external_access=false`: **acceptable for this demo**. I could not get any file/URL read past the guard, and the engine only sees the user's own CSV in the user's own tab. It is cheap defence in depth, so add it after the CSV is loaded.
- No memory limit: **acceptable, non-blocking**. The worst case is the user crashing their own tab with a model-written query. `SET memory_limit='1GB'` would turn the crash into a query error.

## Non-blocking fixes
1. After loading the CSV run `SET enable_external_access=false` (and `SET memory_limit='1GB'`) on the connection, then re-run the string_agg case.
2. Lower `MAX_TABLE_ITEMS` to 3, or reject `string_agg/array_agg/group_concat` when there are 3+ table items.
3. Add a visible Cancel button (terminate worker) for slow queries.
4. Add a 360px dark screenshot check to e2e; round 1 verified no overflow, not re-run on this build.

## Verified OK (unchanged)
BYOK key in React state only (password field, never persisted, sent only to the provider); localStorage holds only saved questions and theme; CSV export formula-safe; no XSS sinks (React text/SVG text); wasm same-origin with SHA-256 part check, no CDN; no secrets in git.

Verdict: **PASS.** Fix the non-blocking items before or after launch; none gates deploy.
