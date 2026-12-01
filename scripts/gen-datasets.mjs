// Generates the synthetic sample datasets (deterministic; not real company data).
import { writeFileSync } from "node:fs";
let s = 42; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const r2 = (n) => Math.round(n * 100) / 100;

// SaaS metrics: one row per month x plan x region
const plans = [["Starter", 29], ["Growth", 99], ["Scale", 299]], regions = ["North America", "Europe", "APAC"];
let saas = "month,plan,region,customers,new_customers,churned_customers,mrr\n";
const cust = {};
for (let m = 0; m < 18; m++) {
  const d = new Date(Date.UTC(2024, 6 + m, 1)).toISOString().slice(0, 10);
  for (const [plan, price] of plans) for (const reg of regions) {
    const k = plan + reg; const prev = cust[k] ?? Math.round(20 + rnd() * 40);
    const nw = Math.round(3 + rnd() * 10 * (1 + m / 18)); const ch = Math.round(prev * (0.02 + rnd() * 0.04));
    const now = prev + nw - ch; cust[k] = now;
    saas += `${d},${plan},${reg},${now},${nw},${ch},${now * price}\n`;
  }
}
writeFileSync("public/datasets/saas-metrics.csv", saas);

// Marketing: one row per day x channel
const channels = [["Search Ads", 1.2, 0.045], ["Social Ads", 0.6, 0.02], ["Email", 0.1, 0.06], ["Affiliates", 0.8, 0.03], ["Content/SEO", 0.2, 0.035]];
let mk = "date,channel,campaign,spend,impressions,clicks,conversions,revenue\n";
for (let day = 0; day < 90; day++) {
  const d = new Date(Date.UTC(2025, 8, 1 + day)).toISOString().slice(0, 10);
  for (const [ch, cpc, cr] of channels) {
    const clicks = Math.round(80 + rnd() * 300 * (1 + (day % 30 > 20 ? 0.4 : 0)));
    const imps = Math.round(clicks * (18 + rnd() * 25)); const conv = Math.round(clicks * cr * (0.7 + rnd() * 0.6));
    mk += `${d},${ch},${pick(["Autumn Launch", "Always On", "Black Friday Prep"])},${r2(clicks * cpc * (0.8 + rnd() * 0.4))},${imps},${clicks},${conv},${r2(conv * (40 + rnd() * 60))}\n`;
  }
}
writeFileSync("public/datasets/marketing-campaigns.csv", mk);
