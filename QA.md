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
