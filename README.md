# InsightBoard AI

**An AI data analyst that removes the wait for reports: ask a CSV questions in plain English and get guarded SQL, a chart and a table, all running privately in your browser.** A built portfolio demo of natural-language analytics by Akshay Kumar (AI engineer).

![InsightBoard AI answering "Which region earns the most revenue?" with a bar chart, table and the SQL](docs/screenshot.png)

Ask your data in plain English. Upload a CSV, type a question, and get a chart, a table, the SQL and a short explanation. The SQL runs **locally in your browser** with DuckDB-WASM.

**Live demo:** https://insightboard-ai.pages.dev

**Source:** https://github.com/akshay-official-me/insightboard-ai

> Portfolio demo project. Demo mode uses a bundled, synthetic sample CSV (generated for this repo, not real company data).

## Features
- **Three sample datasets** (sales, SaaS metrics, marketing campaigns; synthetic) with a one-click gallery, each with its own KPI + chart dashboard, recorded questions and follow-up suggestions.
- **Upload one or many CSVs** (up to 50 MB each, never uploaded); several tables can be joined in one question, with join hints.
- **Auto-dashboard** for any uploaded table (KPIs and charts built from its columns) and **data profiling** (types, nulls, distinct values, ranges, quality notes).
- Plain-English question, then DuckDB SQL, chart + accessible table + explanation. **Follow-up questions** refine the previous answer.
- **Chart switcher** (bar / line / area), **PNG download**, **Explain this result** (plain-language insight, computed locally), formula-safe CSV export.
- **SQL editor** behind the same guard, for people who want to write their own query.
- **History** of recent questions, **saved questions**, and **pinned dashboard** (pins store SQL only, never data) with a **share link** that re-validates every SQL through the guard when opened.
- **Demo mode** (no key): recorded questions per dataset; numbers are computed live by DuckDB. **Bring your own key** (OpenAI, Anthropic or Gemini): key stays in memory, only column names and 3 sample rows go to the provider.
- **SQL guard (allow-list):** one read-only SELECT/WITH; vetted functions only (no file/table functions), loaded tables only, 1,000 rows, 15 s timeout with automatic recovery.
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

## Product upgrade (wave 1, 1 Dec 2026)
Now a multi-page workspace, not one page. Competitor research: `research/COMPETITORS.md`.
- **Landing, one-click demo sign-in and /signin/** (mock session in localStorage; no real accounts).
- **Workspace shell:** a contents page with one numbered question index, divider tabs for the sections, mobile drawer, notifications, ⌘K palette, toasts.
- **Pages:** Today, Ask (answer sentence first, then chart, numbers and SQL; earlier answers stay as notebook cells), Library (search, filter, sort, bulk actions), Dashboards, Watchlist (metric alerts), Datasets, Analytics (charts from the app's own activity), Activity (audit log, CSV export), Team (mock roles), Integrations (API keys, connector previews), Usage & billing (plans shown, no payments), Settings.
- **Answer trust:** every AI answer shows the tables and columns it read, a rule-based confidence label with reasons, retry, and edit-SQL-and-rerun. Streaming is a typing reveal of the answer text.
- **Seeded persistent data** (localStorage). Team members, activity, invoices and connectors are **sample data**; email/Slack delivery and connectors are previews and send nothing.
- Old `/#b=` share links forward to `/share/#b=`.

## What changed in this release
- **Cancel:** a Cancel button replaces Ask / Run SQL while a query runs. It terminates the DuckDB worker (WASM cannot interrupt a query) and rebuilds it from the CSV text kept in memory, the same recovery path as the 15 s timeout. A cancelled question never shows a late answer.
- **What changed, and why:** when a dataset loads, cards compare the latest month with the month before for each measure and name the segment (a text column with 2 to 12 values) that moved the total most. Plain arithmetic in DuckDB plus fixed sentence templates, labelled "Computed from your data, not AI-written", so it is the same in demo mode. It is attribution, not proof of cause. Needs a date column and two months of data; otherwise the card says so.
- **Printable report:** "Print report" on My dashboard prints only the pinned charts (A4, light colours, up to 4 charts in 2 columns, 5 or more in 3 columns) with a title and date. Designed for one page up to about 6 charts; more charts flow onto a second page.
- **Long headers:** a 5,000-character CSV header no longer scrolls the page sideways (names are clipped in chips, wrapped in tiles).
- **Engine lock-down:** after the CSVs load, DuckDB runs with `enable_external_access=false` (no file access at all, as a second layer behind the SQL guard). DuckDB cannot undo it, so loading another CSV rebuilds the engine with all tables and locks it again (about a second; larger files take longer).

## Honest limits
- Cancel and timeout both restart the engine: any queries running at that moment stop too.
- "What changed" compares calendar months only, and the latest month may be partial.
- **BYOK path untested with a live key.** The own-key mode is covered by mocked-provider tests only; it has not been run against a real provider key.
- Free-text questions need your own API key; demo mode only answers the recorded ones.
- Text-to-SQL can be wrong. Always check the SQL shown under "Show the SQL".
- The DuckDB WASM binary is about 33 MB (cached after first load). It is split into 8 MB parts at build time (Cloudflare Pages has a 25 MiB per-file limit) and reassembled in the browser. All assets are self-hosted; no CDN.
- Large CSVs are limited by browser memory.

## Quality
Measured on the live site (Lighthouse, mobile): Performance 92, Accessibility 100, Best Practices 100, SEO 100. axe-core finds no violations on all 14 pages in light and dark at 360 px and 1280 px, and every touch target is at least 44 px (Chromium). e2e suites (11 tests incl. the new features) pass in Chromium and Firefox (WebKit could not be run on the build host, so it is untested).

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

## Auto-deploy

Every push to `main` runs lint, tests, build and browser tests in [GitHub Actions](https://github.com/akshay-official-me/insightboard-ai/actions). If all pass, the build is deployed to https://insightboard-ai.pages.dev (Cloudflare Pages).
