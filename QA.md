# QA: insightboard-ai product upgrade (live https://insightboard-ai.pages.dev, 1 Dec 2026)

**Verdict: PASS (re-test of 477a20e on live, 1 Dec 2026). Initial round was FAIL; fixed and re-verified live: /app/team, /activity, /app, /settings scrollWidth = 360 in light and dark; welcome modal no longer opens on `?q=` deep links; Pin shows "Pinned to Dashboards." aria-live line. Design review: no generic AI look: PASS.**

_Original round (FAIL) follows._
Tested live in Chromium (Playwright), light/dark x 1280/360, against PRODUCT-UPGRADE.md + DESIGN-BAR.md.

## Defects
1. **BLOCKER (360px gate): /app/team scrolls horizontally** (light and dark, document 577px in 360px). The members `<table class="min-w-[34rem]">` is not inside an `overflow-x-auto` wrapper (or the wrapper is missing `min-w-0`). Fix: wrap the table in `div.overflow-x-auto` or switch to stacked cards below `sm`.
2. Minor: the welcome modal opens on every fresh visit to any /app/* URL until finished or skipped (covers the page for deep links such as /app/ask?q=…). Acceptable for first run; consider not showing it when arriving by deep link.
3. Minor: Pin/Save give no visible confirmation in my capture (no toast/status text found). Add an `aria-live` toast so the action is announced.

## Passed (evidence)
- 14 routes (landing, signin, app, ask, dashboards, data, library, watchlist, analytics, activity, team, integrations, billing, settings, share): load with correct h1, no overflow at 1280 or 360 except defect 1, 0 console/page errors (request "failures" seen were aborted prefetch/blob navigations, not errors).
- Landing "Open the demo workspace" goes straight in; sign-in page has one-click demo user plus email form with "no real accounts" text. 3-step onboarding (pick goal, load sample into DuckDB, run first question) works; Skip persists across reload.
- Ask (demo): recorded query computed live by DuckDB (South 413,855 …), SQL shown/editable, confidence + "Why?", Bar/Line/Area switch, PNG and CSV download OK, Pin, Save, Follow up. Dashboards (3/12 charts) and Library (saved 5 / history 8, search/sort/table filter, Export CSV) persist across reload.
- ⌘K palette works. Watchlist alerts, Team/Billing/Integrations/Settings/Analytics/Activity all carry explicit demo/sample/mock labels ("Roles are mock", "nothing is ever charged", "keys are placeholders").
- Security: CSP/XFO/nosniff live; no secrets in git/bundle; `npm audit --omit=dev` 0 vulns. SQL guard verified in the SQL editor: `read_csv('https://…')`, `read_text('/etc/passwd')` rejected ("function not allowed"); COPY, INSTALL, DROP and `SELECT 1; DROP …` rejected; `SELECT '<img onerror>'` rendered as text. CSV with HTML in headers and cells renders inert.
- research/COMPETITORS.md present (71 lines, linked products, matrix). Honesty not spot-verified line by line beyond headings.
- Design review: own identity (display serif, mono caps labels, navy + vermilion on cream / deep navy dark), clean empty states and modal. Screenshots: docs/design-review/qa-*.png.

## Not verified
Own-key (real model) flow, share-link round trip (dialog said "copy the link shown below"), Safari/WebKit, screen-reader pass, CSV formula-injection on export, alert firing.

---

# QA — insightboard-ai (commit 5f1e5b4, live https://insightboard-ai.pages.dev) — QA Engineer 2, 1 Dec 2026

**Verdict: PASS** (hydration preventive fix; functional/security scope). Design review not requested for this item (queued per DESIGN-BAR.md "design pass after functional PASS").

| Check | Result |
|---|---|
| Live loads, 3 datasets, sample question | Click "Which region earns the most revenue?" → 4 SVG charts + 4 tables rendered |
| Console | 0 errors/warnings/page errors on load, after a question, and after pin + reload (no #418) |
| Print date | Pin a chart, reload, print media: "1 pinned chart · 1 December 2026 · …" = today's date, en-GB format; shown only after mount (`insightboard.tsx:97`) |
| Repo gates | lint clean, 111 unit tests pass |
| Lighthouse mobile | Perf 95, A11y 100, BP 100, SEO 100 |

Notes: working tree has an unrelated modified `docs/screenshot.png` (not committed by me). Not verified: print-preview PDF rendering by eye; the date at a midnight rollover.

## Design re-review on live, 2026-12-01, commit b668bf0: **PASS**
Clean clone: lint clean, 111 unit tests, build OK, audit 0. Headers on 3 curls: 200, CSP, XFO DENY, nosniff.
### Functional regression: PASS
- Repo e2e against live: 21/21 (includes Cancel recovery, change cards, 5000-char header, print report, axe 0 and 44px targets, light and dark, 360 and 1280).
- Demo loaded in 2.2s. Change cards still match: Dec vs Nov revenue +$26,105 (+18.24%), West about 69%.
- SQL guard: 21/21 bypass attempts rejected. A second CSV after the lock works and `sales` still answers (288 rows). CSV export cells starting with = + - @ are prefixed with '. XSS strings render as text.
- Hydration fix holds: no console errors and no React #418 on all 4 viewport and theme runs (plus the demo load). Saved dark choice and OS dark preference both apply on load. No sideways scroll.
### Design review: no generic AI look: **PASS**
Screenshots: `docs/design-review/qa-{1280,360}-{light,dark}-{1-home,2-loaded,3-sql}.png`.
- Identity "The Ledger": Fraunces serif display, Hanken Grotesk, JetBrains Mono; ivory/navy/vermilion light, midnight/chartreuse/coral dark, drawn separately. Hero is a live bar-and-line chart with a callout, a three-fact trust strip (0 bytes leave the tab, read-only guard, DuckDB runs the numbers), numbered sections, custom empty-state art. No purple, no emoji.
- Reads as a product: KPI tiles, change cards, dashboard charts, saved questions and history rail.
- Different from flowpilot-ai (graph paper, vermilion/amber, ticket cards): yes.
- Polish, not blockers: x-axis product labels in "Top 5 products" are clipped at the bottom of the chart (dark, 1280); the "Ask" button looks disabled-grey on an empty box, which is correct but low contrast in light mode.
Not verified: live BYOK, Firefox/WebKit on live, Lighthouse re-run, a direct probe of the external-access lock (guard rejects file reads first).
