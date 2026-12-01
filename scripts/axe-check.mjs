// Usage: BASE_URL=http://localhost:4173 node scripts/axe-check.mjs  (needs a built site being served)
import { chromium } from "@playwright/test";
import { createRequire } from "node:module";
const axe = createRequire(import.meta.url)("axe-core/axe.min.js") ? (await import("node:fs")).readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8") : "";
const base = process.env.BASE_URL || "http://localhost:4173";
const b = await chromium.launch(); let bad = 0;
for (const w of [360, 1280]) for (const theme of ["light", "dark"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: theme });
  const p = await ctx.newPage(); await p.goto(base); await p.mouse.click(2, 2);
  await p.getByText(/sales: 288 rows/).waitFor({ timeout: 90000 });
  await p.getByRole("button", { name: "How does monthly revenue change over the year?" }).click();
  await p.getByTestId("result").waitFor();
  await p.getByRole("button", { name: "Explain this result" }).click();
  await p.getByRole("button", { name: /Pin to my dashboard/i }).first().click().catch(() => {});
  await p.locator("summary").first().click().catch(() => {});
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(() => window.axe.run());
  const small = await p.evaluate(() => [...document.querySelectorAll("button,a,input,select,summary,[role=radio]")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43 || (r.width < 43 && e.tagName !== "A")) && !e.closest(".sr-only") && getComputedStyle(e).position !== "absolute"; }).map((e) => (e.textContent || e.getAttribute("aria-label") || e.tagName).slice(0, 30)));
  for (const v of r.violations) console.log(v.nodes.map((n) => n.html.slice(0, 160)).join("\n")); console.log(w, theme, "violations:", r.violations.length, r.violations.map((v) => v.id + ":" + v.nodes.length).join(","), "tiny targets:", small.length, small.slice(0, 5).join("|"));
  bad += r.violations.length; await ctx.close();
}
await b.close(); process.exit(bad ? 1 : 0);
