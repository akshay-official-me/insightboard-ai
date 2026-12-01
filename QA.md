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
