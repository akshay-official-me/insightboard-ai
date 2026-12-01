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

## Live re-test 2026-12-01 (https://insightboard-ai.pages.dev, main 2c4c8b1): PASS
- All prior payloads rejected by the guard in <200 ms (BYOK, mocked model reply): `$$` file/url/desync, `FROM sales, 'x.csv'`, `FROM sales, $$x$$`, `E'a'`, `JOIN 'x.csv'`, 6-way cross join, `WITH RECURSIVE`, `read_csv`, backslash, backtick.
- Timeout: guard-legal 4-way cross join (6.9B rows) stopped with "longer than 15 s" (~32 s incl. retry); the next normal query then ran (5 rows, AI-generated). App recovers.
- Demo mode: sample loads (288 rows), recorded demo run shows chart + 5 rows.
- Non-blocking: timeout error takes ~32 s to appear (two 15 s attempts); consider not retrying after a timeout.

## Live walkthrough 2026-12-01 (360px, light and dark): PASS
- Recorded question "Which region earns the most revenue?" → chart + 4-row table; Save question works ("Saved questions" appears); Download CSV gives insightboard-result.csv (header + 4 rows). Theme toggle works.
- No horizontal overflow (scrollWidth 360) and no console errors in light or dark. Blocker payloads/runaway-join recovery: see section above (PASS).
- Untested: BYOK with a live key; automated contrast measurement; reload persistence of saved questions; other browsers; screen reader.

## Final live QA 2026-12-01 (main 52cc47a): PASS
Lighthouse mobile (independent, once): Perf 96 / A11y 100 / BP 100 / SEO 100.
Live e2e vs https://insightboard-ai.pages.dev: 5/5 pass (recorded question as FIRST action with lazy DuckDB, chart+table, saved question survives reload, BYOK guard bypass rejected, runaway query times out and app recovers, dollar-quote rejected).
Extra guard probes on live (mocked model output): 13/13 rejected incl. quoted "read_csv", glob, quoted "glob", generate_series (alone and joined), range, $$ quoting, duckdb_settings, getenv, COPY, stacked DROP, URL-as-table. Own-CSV upload works as first action.
axe (a/aa/best-practice): 0 violations light+dark, 360+1280 with a result shown.
Method: independent run on the LIVE URL, headless Chromium, 1 Dec 2026. Meta: title, description, og:image (https abs), twitter tags present; og.png 200 image/png 1200x630; robots.txt present. Secrets: git grep + live JS bundles: none. README has pitch, screenshot, features, stack, how-it-works, live link, honest limits; BYOK still marked untested with a live key. Untested: BYOK with a real key, WebKit/Safari, screen reader.
No failures.

## Live QA, feature batch (1b0d9e0) 2026-12-01: PASS (security + function); 5 non-blocking defects
Target https://insightboard-ai.pages.dev, headless Chromium, independent scripts (not the repo's).
- Repo e2e run against live: 11/11 pass (gallery, chart switcher/PNG/explain, SQL editor, 2-CSV join + profile + auto dashboard, pin/history/share link, tampered link, saved questions, BYOK guard, runaway-query recovery, dollar quoting). scripts/axe-check.mjs on live: 0 violations at 360/1280 light/dark.
- SQL editor: 70 bypass/DDL/DML/file/URL/system-table/Unicode/comment/stacked-statement payloads: 69 rejected; only `SELECT * FROM sales TABLESAMPLE 10` runs (harmless, read-only). No external requests, no page errors.
- Tampered share link (#b=): 14 forbidden-SQL pins (read_csv quoted/unquoted, file/URL as table, DROP, CREATE, COPY, ATTACH, INSTALL, glob, generate_series, $$, getenv, duckdb_settings) all blocked with an alert, no chart. XSS in title/dataset name: no execution. Bad base64/JSON, __proto__, unknown dataset, 500 pins (capped at 12), 100 KB SQL: handled, no crash.
- Uploads: empty, header-only, 1500 columns, odd/duplicate/SQL-keyword/HTML headers (renamed a_1, column2; HTML shown as text, no XSS), ragged rows, BOM, 300k rows (loads in ~3 s), binary file (clear error), `sales (1).csv` -> sales_1, weird names sanitised. CSV export neutralises formula cells (= + - @ and tab) with a leading '.
- Demo/no-key: unrecorded free text gets an honest message, no result; dataset switching works; keyboard: 58 tab stops all with visible focus, recorded question runs with Enter; no overflow at 360px.
Defects (none blocks release):
1. [Low] 5000-char unbroken CSV header makes the table pill overflow: page scrolls horizontally (scrollWidth +34,132 px at 1280). Fix: `break-all`/`max-w-full truncate` on the chip.
2. [Medium vs brief] Touch targets under 44px at 360px (23): dataset chips 30px, suggested questions 30px, "Show the numbers" 32px, Ask/SQL editor/table chips/✕ 36px, GitHub 36px, mode radios 38px, theme 43x38. Meets WCAG 2.2 AA (24px) but not the 44px goal. Fix: min-h-11 on those.
3. [Low] The lazy DuckDB load starts only on a LATER interaction if the first click/keypress happens before hydration (12/12 forced-early clicks left "Sample data loads…" until a second interaction). Fix: also start loading on idle or after mount if an interaction already happened.
4. [Low] "Use my own key" with an empty key and Ask shows "Demo mode only answers the recorded questions…". Fix: show "Enter your API key".
5. [Low] Uploading `sales.csv` silently replaces the built-in sales table (recorded questions then fail); empty file and a .txt are accepted as "0 rows" with no warning. Fix: warn/rename on collision with a bundled table; reject 0-row files with a message.
Untested: BYOK with a live key, WebKit/Safari, Excel (dropped), screen reader.

## Polish re-check on live 2026-12-01: PASS (a7f3a11)
- Headers: CSP, X-Frame-Options DENY, nosniff, referrer strict-origin-when-cross-origin all present. No CSP violations/console errors in demo flows.
- Early click (before hydration) now starts the DuckDB load (PASS); recorded question as first action works at 1280 dark (PASS).
- Uploading sales.csv keeps built-in sales (288 rows) and adds sales_2 (PASS). Empty own key shows "Enter your API key above..." (PASS). Touch targets <44px at 360px: 0 (PASS); no overflow.
- React #418 (hydration mismatch, harmless): reproduced on ALL THREE sites, not only flowpilot, in Chromium and Firefox at ~1 in 15 loads (flow 1/15 Chromium, ib 1/15 + dc 1/15 Firefox; 1 more flow hit in 60 Chromium). Served HTML is byte-identical across 8 fetches, so the mismatch is client-side first-render (shared template pattern, e.g. Date.now/localStorage/theme state read during first render; flowpilot use-board.ts:12 useState(() => Date.now()) is one candidate, unconfirmed). React recovers by client-rendering: after a hit, sample inbox loaded and theme toggle worked. No user-visible impact seen. Fix (non-blocking): initialise time/localStorage/theme state to a fixed value and set it in useEffect. Unverified: exact source line.
Note: after uploading a CSV, recorded sales questions are no longer listed (dataset switches to the upload) - expected.
