// Seeded sample workspace for the fictional "Harbourline Supply Co." Everything here is invented sample data, labelled as such in the UI.
export type Role = "Owner" | "Admin" | "Analyst" | "Viewer";
export type Member = { id: string; name: string; email: string; role: Role; status: "active" | "invited"; lastSeen: number };
export type Activity = { id: string; at: number; actor: string; kind: ActivityKind; target: string; detail?: string; ms?: number; table?: string; source?: "recorded" | "ai" | "sql" };
export type ActivityKind = "question" | "sql" | "pin" | "dataset" | "share" | "export" | "member" | "role" | "apikey" | "alert" | "login" | "settings";
export type Note = { id: string; at: number; title: string; body: string; href?: string; read: boolean };
export type ApiKey = { id: string; name: string; prefix: string; created: number; lastUsed?: number; scope: "read" | "read-write" };
export type Prefs = { plan: "Free" | "Pro" | "Team"; workspace: string; digest: boolean; alertEmails: boolean; weekStart: "Mon" | "Sun"; currency: "USD" };

export const DEMO_USER = { name: "Priya Raman", email: "priya@harbourline.example", role: "Owner" as Role, title: "Head of Analytics" };
export const DEFAULT_PREFS: Prefs = { plan: "Team", workspace: "Harbourline Supply Co.", digest: true, alertEmails: false, weekStart: "Mon", currency: "USD" };
const D = 86_400_000, H = 3_600_000;

export const seedMembers = (now: number): Member[] => [
  { id: "m1", name: "Priya Raman", email: "priya@harbourline.example", role: "Owner", status: "active", lastSeen: now },
  { id: "m2", name: "Marcus Webb", email: "marcus@harbourline.example", role: "Admin", status: "active", lastSeen: now - 3 * H },
  { id: "m3", name: "Elena Sorokina", email: "elena@harbourline.example", role: "Analyst", status: "active", lastSeen: now - 1 * D },
  { id: "m4", name: "Tom Ashby", email: "tom@harbourline.example", role: "Analyst", status: "active", lastSeen: now - 2 * D },
  { id: "m5", name: "Jo Okafor", email: "jo@harbourline.example", role: "Viewer", status: "invited", lastSeen: 0 },
];

/** Deterministic pseudo-random so every first load looks the same. */
function rng(seed: number) { let x = seed; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); }
const QUESTIONS: [string, string, "recorded" | "ai"][] = [
  ["Which region earns the most revenue?", "sales", "recorded"], ["What is monthly revenue?", "sales", "recorded"], ["Which 3 months were the best?", "sales", "recorded"],
  ["How does MRR grow month by month?", "saas", "recorded"], ["What is the churn rate by plan?", "saas", "recorded"], ["Which channel returns the most per dollar spent?", "marketing", "ai"],
  ["Show monthly revenue for the top region only", "sales", "recorded"], ["Which plan brings in the most MRR today?", "saas", "recorded"], ["Cost per conversion by channel", "marketing", "ai"],
];
export function seedActivity(now: number): Activity[] {
  const r = rng(7), out: Activity[] = [];
  const names = ["Priya Raman", "Marcus Webb", "Elena Sorokina", "Tom Ashby"];
  for (let d = 29; d >= 0; d--) {
    const n = 2 + Math.floor(r() * 6) + (d % 7 === 0 || d % 7 === 6 ? -2 : 1);
    for (let i = 0; i < Math.max(n, 1); i++) {
      const q = QUESTIONS[Math.floor(r() * QUESTIONS.length)], at = now - d * D - Math.floor(r() * 9 * H) - 30 * 60_000;
      const isSql = r() < 0.18;
      out.push({ id: `s${d}-${i}`, at, actor: names[Math.floor(r() * names.length)], kind: isSql ? "sql" : "question", target: isSql ? "SELECT … (SQL editor)" : q[0], table: q[1], source: isSql ? "sql" : q[2], ms: 60 + Math.floor(r() * 420) + (q[2] === "ai" ? 900 : 0) });
    }
  }
  out.push(
    { id: "e1", at: now - 26 * D, actor: "Priya Raman", kind: "dataset", target: "Loaded Retail sales sample" },
    { id: "e2", at: now - 21 * D, actor: "Marcus Webb", kind: "member", target: "Invited elena@harbourline.example", detail: "as Analyst" },
    { id: "e3", at: now - 18 * D, actor: "Priya Raman", kind: "pin", target: "Pinned “Revenue by region” to Q4 board" },
    { id: "e4", at: now - 12 * D, actor: "Marcus Webb", kind: "role", target: "Changed Tom Ashby", detail: "Viewer → Analyst" },
    { id: "e5", at: now - 9 * D, actor: "Priya Raman", kind: "apikey", target: "Created API key “Finance sheet sync”" },
    { id: "e6", at: now - 6 * D, actor: "Elena Sorokina", kind: "share", target: "Created share link for Q4 board" },
    { id: "e7", at: now - 4 * D, actor: "Priya Raman", kind: "alert", target: "Enabled alert “Monthly churn rises above 3%”" },
    { id: "e8", at: now - 2 * D, actor: "Tom Ashby", kind: "export", target: "Exported result as CSV", detail: "Revenue by region" },
    { id: "e9", at: now - 5 * H, actor: "Marcus Webb", kind: "member", target: "Invited jo@harbourline.example", detail: "as Viewer" },
  );
  return out.sort((a, b) => b.at - a.at);
}
export const seedNotes = (now: number): Note[] => [
  { id: "n1", at: now - 2 * H, title: "Churn alert is close to its limit", body: "Monthly churn is 2.4%; your rule fires above 3%.", href: "/app/watchlist/", read: false },
  { id: "n2", at: now - 5 * H, title: "Jo Okafor was invited", body: "Marcus Webb invited jo@harbourline.example as Viewer.", href: "/app/team/", read: false },
  { id: "n3", at: now - 1 * D, title: "Weekly digest is ready", body: "3 metrics changed more than 10% since last week.", href: "/app/", read: true },
  { id: "n4", at: now - 4 * D, title: "Elena shared the Q4 board", body: "A read-only link was created. It holds queries, never data.", href: "/app/dashboards/", read: true },
];
export const seedKeys = (now: number): ApiKey[] => [{ id: "k1", name: "Finance sheet sync", prefix: "ib_live_4f9a", created: now - 9 * D, lastUsed: now - 2 * H, scope: "read" }];

import type { SavedQuestion } from "./saved";
import type { HistoryItem } from "./history";
export const seedSaved = (now: number): SavedQuestion[] => [
  { id: "sv1", question: "Which region earns the most revenue?", table: "sales", at: now - 20 * D },
  { id: "sv2", question: "How does MRR grow month by month?", table: "saas", at: now - 14 * D },
  { id: "sv3", question: "What is the churn rate by plan?", table: "saas", at: now - 11 * D },
  { id: "sv4", question: "Which 3 months were the best?", table: "sales", at: now - 7 * D },
  { id: "sv5", question: "Which plan brings in the most MRR today?", table: "saas", at: now - 3 * D },
];
export const seedHistory = (now: number): HistoryItem[] => [
  ["Which region earns the most revenue?", "question", "sales"], ["What is the churn rate by plan?", "question", "saas"], ["SELECT region, SUM(units) AS units FROM sales GROUP BY region ORDER BY units DESC", "sql", "sales"],
  ["How does MRR grow month by month?", "question", "saas"], ["Which 3 months were the best?", "question", "sales"], ["SELECT plan, SUM(mrr) AS mrr FROM saas GROUP BY plan", "sql", "saas"],
  ["Which plan brings in the most MRR today?", "question", "saas"], ["Which region adds the most new customers?", "question", "saas"],
].map(([text, kind, table], i) => ({ id: `h${i}`, text, kind: kind as HistoryItem["kind"], table, at: now - (i * 1.3 + 0.2) * D }));
