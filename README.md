# InsightBoard AI

**Ask a CSV questions in plain English and get safe SQL, a chart and a table, all running in your browser.**

![InsightBoard AI answering "Which region earns the most revenue?" with a bar chart, table and the SQL](docs/screenshot.png)

Ask your data in plain English. Upload a CSV, type a question, and get a chart, a table, the SQL and a short explanation. The SQL runs **locally in your browser** with DuckDB-WASM.

**Live demo:** https://insightboard-ai.pages.dev

> Portfolio demo project. Demo mode uses a bundled, synthetic sample CSV (generated for this repo, not real company data).

## Features
- Upload any CSV (up to 50 MB); it is queried in-browser and never uploaded.
- Plain-English question, then AI-written DuckDB SQL, results as bar/line chart + accessible table + explanation.
- **Demo mode** (no key): five recorded questions on the sample data. The SQL and explanation are recorded; the numbers are computed live by DuckDB on the sample.
- **Bring your own key** (OpenAI, Anthropic or Gemini): the key lives in memory only, is never stored, logged or sent anywhere except the provider you choose. Only column names, types and 3 sample rows are sent to the provider, never the full file.
- **SQL guard (allow-list):** one read-only `SELECT`/`WITH` statement; only vetted aggregate/math/string/date functions (no file or table functions, `getenv`, `generate_series`, `repeat`...); only the loaded tables; results capped at 1,000 rows and 15 s. On a rejected or failing query the model gets one retry with the error. The wasm parts are SHA-256 verified before use.
- Saved questions (localStorage; questions only), formula-safe CSV export (`= + - @` cells are neutralised against spreadsheet injection).
- Light/dark, responsive, keyboard accessible.

## How it works
```mermaid
flowchart LR
  A[CSV upload] --> B[DuckDB-WASM table]
  Q[Question] --> C{Mode}
  C -->|Demo| D[Recorded SQL]
  C -->|Own key| E[LLM: schema + 3 rows -> JSON SQL]
  E --> G[SQL guard SELECT-only]
  D --> G
  G --> B
  B --> R[Chart + table + explanation]
  R --> X[Formula-safe CSV export]
```

## Honest limits
- **BYOK path untested with a live key.** The own-key mode is covered by mocked-provider tests only; it has not been run against a real provider key.
- Free-text questions need your own API key; demo mode only answers the recorded ones.
- Text-to-SQL can be wrong. Always check the SQL shown under "Show the SQL".
- The DuckDB WASM binary is about 33 MB (cached after first load). It is split into 8 MB parts at build time (Cloudflare Pages has a 25 MiB per-file limit) and reassembled in the browser. All assets are self-hosted; no CDN.
- Large CSVs are limited by browser memory.

## Quality
Measured on the live site (Lighthouse, mobile): Performance LH_PERF, Accessibility 100, Best Practices 100, SEO 100. axe-core finds no violations in light or dark at 360 px and 1280 px. e2e suites pass in Chromium and Firefox (WebKit could not be run on the build host, so it is untested).

## Tech
Next.js (static export), TypeScript, Tailwind 4, DuckDB-WASM 1.30, Vitest, Playwright. No backend, no database, no server cost.

## Run
```bash
npm ci --include=dev
npm run dev            # copies DuckDB assets, then starts Next
npm run lint && npm test && npm run build && npm run e2e
```
Deploy: `npm run build` then `wrangler pages deploy out --project-name insightboard-ai`.

## Built by
Akshay Kumar, available for freelance AI and full-stack projects. Profile links: _placeholder_.

MIT licensed.
