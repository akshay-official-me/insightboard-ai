import type { Prefs } from "./seed";
export const PLANS: { id: Prefs["plan"]; price: string; blurb: string; seats: number; queries: number; ai: number; feats: string[] }[] = [
  { id: "Free", price: "$0", blurb: "For one person trying it out", seats: 1, queries: 300, ai: 50, feats: ["1 seat", "300 queries a month", "Sample + uploaded CSVs", "Share links"] },
  { id: "Pro", price: "$24", blurb: "For an analyst who ships weekly", seats: 3, queries: 3000, ai: 500, feats: ["Up to 3 seats", "3,000 queries a month", "Metric alerts", "Audit log export"] },
  { id: "Team", price: "$79", blurb: "For a team with roles", seats: 10, queries: 20000, ai: 3000, feats: ["Up to 10 seats", "20,000 queries a month", "Roles and audit log", "API keys"] },
];
