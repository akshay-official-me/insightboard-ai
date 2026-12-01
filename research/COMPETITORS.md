# InsightBoard AI: competitor research (1 Dec 2026)

Sources: public product, pricing and docs pages only. Inspiration for features and workflow, never brand, copy or layout.
Verification: Hex, ThoughtSpot and Metabase pricing were read on their live pricing pages on 1 Dec 2026. Julius, Tableau Pulse and Power BI Copilot pages returned HTTP 403 to the fetcher, so their entries come from earlier public knowledge and are marked (unverified today). "Praise / complaints" are recurring themes seen in public reviews (G2, Reddit, vendor forums), paraphrased, not quotes.

## 1. Julius AI — https://julius.ai
- Core: chat with an uploaded CSV/Excel/Google Sheet; it writes Python, shows charts, offers follow-up questions; connectors to databases (unverified today).
- Workflow: upload → ask → chart + code → export; saved "notebooks"/conversations; scheduled reports on paid tiers.
- UI/UX: chat-first, left conversation list, file chips, code toggle.
- Onboarding: Google sign-up, sample prompts on an empty chat.
- Pricing (unverified today): free limited messages, paid roughly $20-$40/month, team tier above.
- Praise: fast to first chart, friendly for non-coders. Complaints: data is uploaded to their cloud, message caps, answers are model-written code so numbers can silently be wrong, hard to audit.

## 2. Hex — https://hex.tech (pricing read 1 Dec 2026)
- Core: collaborative notebooks (SQL, Python, no-code cells), an AI agent that writes cells, published "apps" for stakeholders, scheduled runs and alerts.
- Workflow: connect warehouse → explore in notebook → publish interactive app → schedule/alert.
- UI/UX: dense notebook with an app builder; sharing and permissions per project.
- Onboarding: free Community plan, or a 14-day Team trial without a card.
- Pricing: Community free; Professional $36/editor/month; Team $75/editor/month; Enterprise custom.
- Praise: SQL+Python in one place, polished apps. Complaints: steep for non-analysts, per-editor cost, learning curve.

## 3. Tableau Pulse — https://www.tableau.com/products/pulse (unverified today)
- Core: metrics layer with personalised "metric cards", AI-generated insight summaries ("what changed and why"), digests by email/Slack.
- Workflow: admin defines metrics → users follow metrics → get digests and drill into drivers.
- UI/UX: card feed with sparkline and a plain-language headline, a "top contributors" breakdown.
- Pricing (unverified): bundled into Tableau Cloud licences (Creator/Explorer/Viewer, per user per month).
- Praise: proactive, no dashboard-hunting. Complaints: needs Tableau licences and a modelled metrics layer, little free-form asking.

## 4. ThoughtSpot — https://www.thoughtspot.com/pricing (read 1 Dec 2026)
- Core: natural-language search over a governed model, AI dashboards ("Liveboards"), anomaly detection and KPI alerts, live warehouse connectors, Slack integration.
- Pricing: Essentials $25/user/month annual (5-50 users); Pro $50/user/month annual; Enterprise custom; free Developer edition for one year.
- Praise: search-like UX, governed answers. Complaints: heavy setup, modelling needed, cost climbs with seats.

## 5. Metabase — https://www.metabase.com/pricing (read 1 Dec 2026)
- Core: query builder + SQL editor, dashboards, "Metabot" AI questions, scheduled email/Slack delivery and alerts, 20+ connectors, open source.
- Pricing: Open source free; Starter $100/month + $6/user (5 users incl.); Pro $575/month + $12/user; Enterprise from $20,000/year. Metabot BYO key free.
- Praise: easy self-serve, open source, good embedding. Complaints: charts look dated, AI is new, granular permissions are in paid tiers.

## 6. Power BI Copilot — https://powerbi.microsoft.com (unverified today)
- Core: Copilot writes report pages and DAX, answers questions about a semantic model, narrative summaries.
- Pricing (unverified): Copilot needs a paid Fabric/Premium capacity; per-user plans add up.
- Praise: deep Microsoft integration. Complaints: capacity cost, DAX complexity, Copilot quality depends on a well-built model.

## Feature matrix (Y = yes, P = partly, N = no; competitor cells from sources above)
| Feature | Julius | Hex | Pulse | ThoughtSpot | Metabase | Power BI | InsightBoard (this build) |
|---|---|---|---|---|---|---|---|
| Ask in plain English | Y | Y | P | Y | Y | Y | Y |
| SQL editor | P | Y | N | P | Y | N | Y |
| Data stays in the browser | N | N | N | N | N | N | **Y** |
| Shows the SQL behind every answer | P (code) | Y | N | P | Y | P | **Y, guarded** |
| Metric watchlist + change alerts | P | Y | Y | Y | Y | P | Y (computed locally) |
| Pinned dashboards + share link | P | Y | P | Y | Y | Y | Y (link holds SQL only, no data) |
| Saved library, search, bulk actions | P | Y | N | Y | Y | Y | Y |
| Scheduled reports | P | Y | Y | Y | Y | Y | P (schedule UI, demo delivery only) |
| Team roles / audit log | P | Y | Y | Y | paid | Y | Y (sample members) |
| Command palette | N | Y | N | N | P | N | Y |
| Works with no AI key | N | N | N | N | Y (no AI) | N | **Y (recorded runs)** |
| Free to try, no card | Y | Y | N | trial | OSS | N | Y |

## Best features to adopt (and where they land)
1. Pulse-style metric cards with a one-line "what changed and top contributor" headline → Watchlist page and Overview feed.
2. Hex-style published read-only dashboards with a share link → Dashboards page, link holds SQL only.
3. Metabase/ThoughtSpot alerts on a KPI threshold → Alerts rules, evaluated in-browser, delivered to the notification bell.
4. Julius-style follow-up suggestions and chart switcher → kept on Ask, plus confidence and "edit SQL and re-run".
5. Library with search/filter/sort/bulk actions (Metabase collections) → Library page.
6. Hex/Raycast-style command palette → ⌘K everywhere.

## Where we beat them (our edge)
1. **Privacy by construction**: DuckDB-WASM runs the query in the tab; CSVs are never uploaded; with an AI key only column names and 3 sample rows go out. Julius, Hex, Tableau, ThoughtSpot and Power BI all need the data in their cloud.
2. **Every number is database-computed and auditable**: each answer shows the guarded SQL, a confidence label and sources (table and columns), and the SQL is validated by an allow-list guard before it runs. No LLM-invented figures.
3. **Zero setup and no key needed**: one-click demo workspace, recorded runs when no key is set, BYO key for live questions; no semantic model to build first (ThoughtSpot, Tableau, Power BI all need one).
