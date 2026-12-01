import type { GlyphName } from "@/components/kit/glyph";
export type NavItem = { href: string; label: string; icon: GlyphName; blurb: string };
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Workspace", items: [
    { href: "/app/", label: "Overview", icon: "home", blurb: "Metrics, changes and your next steps" },
    { href: "/app/ask/", label: "Ask", icon: "ask", blurb: "Questions in English or SQL" },
    { href: "/app/library/", label: "Library", icon: "library", blurb: "Saved questions and history" },
    { href: "/app/dashboards/", label: "Dashboards", icon: "boards", blurb: "Pinned charts, share and print" },
    { href: "/app/watchlist/", label: "Watchlist", icon: "watch", blurb: "Metric alerts" },
  ] },
  { group: "Data", items: [{ href: "/app/data/", label: "Datasets", icon: "data", blurb: "Samples, uploads and profiling" }] },
  { group: "Insights", items: [
    { href: "/app/analytics/", label: "Analytics", icon: "chart", blurb: "How your workspace uses data" },
    { href: "/app/activity/", label: "Activity", icon: "clock", blurb: "Audit log" },
  ] },
  { group: "Admin", items: [
    { href: "/app/team/", label: "Team", icon: "team", blurb: "Members and roles" },
    { href: "/app/integrations/", label: "Integrations", icon: "plug", blurb: "API keys and connectors" },
    { href: "/app/billing/", label: "Usage & billing", icon: "card", blurb: "Plan, limits, invoices" },
    { href: "/app/settings/", label: "Settings", icon: "gear", blurb: "Workspace, AI, appearance" },
  ] },
];
export const labelFor = (path: string) => NAV.flatMap((g) => g.items).find((n) => n.href === (path.endsWith("/") ? path : `${path}/`));
