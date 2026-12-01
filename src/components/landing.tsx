import Link from "next/link";
import { Hero } from "@/components/hero";
import { DemoButton } from "@/components/demo-button";
import { Logo } from "@/components/kit/icons";
import { Glyph, type GlyphName } from "@/components/kit/glyph";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";
import { ShareRedirect } from "./share-redirect";

const FEATURES: { icon: GlyphName; t: string; d: string }[] = [
  { icon: "ask", t: "Answers you can audit", d: "Every answer ships with its SQL, the tables and columns it read, and a plain confidence label with reasons. Edit the SQL and re-run in one click." },
  { icon: "lock", t: "Your data never leaves the tab", d: "DuckDB runs in your browser. CSVs are not uploaded; an optional AI key sees column names and three sample rows only." },
  { icon: "watch", t: "Alerts without a server", d: "Pick a metric and a limit. Breaches are checked locally and land in the notification bell, with what changed and the biggest contributor." },
  { icon: "boards", t: "Dashboards that re-run live", d: "Pin any result. The board re-queries on open, prints as a one-page report, and shares as a link that holds SQL, never data." },
  { icon: "library", t: "A library the whole team uses", d: "Saved questions and history with search, filters, sorting and bulk actions. Jump anywhere with ⌘K." },
  { icon: "team", t: "Roles, audit log and API keys", d: "Owner, Admin, Analyst and Viewer roles, a searchable audit log with CSV export, and scoped keys that can be revoked." },
];
const STEPS = [["Bring data", "Open a sample set or drop in CSVs. A profile flags missing values and outliers."], ["Ask in English", "Get a chart, a table and the exact SQL, checked by a read-only guard."], ["Keep and share", "Save the question, pin the chart, set an alert, send a link."]];
const FAQ = [
  ["Do I need an API key?", "No. Demo mode answers recorded questions on the sample data with real numbers computed live. Add your own OpenAI, Anthropic or Gemini key to ask anything."],
  ["Is my data uploaded anywhere?", "No. Files are parsed and queried inside the browser tab. With your own key, only column names and three sample rows per table go to your provider."],
  ["Can the AI invent numbers?", "It writes SQL, DuckDB computes the numbers. The SQL passes an allow-list guard first and is always shown."],
  ["Is this a real product?", "It is a working portfolio demo by Akshay Kumar. Teams, billing, connectors and invoices are sample screens: nothing is charged or sent."],
];

export function Landing() {
  return (
    <>
      <ShareRedirect />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="border-b-2 border-foreground/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-3"><Logo /><span className="font-display text-xl font-semibold tracking-tight">InsightBoard AI</span></Link>
          <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
            <a href="#features" className="hidden min-h-11 items-center px-3 text-sm hover:underline md:inline-flex">Features</a>
            <a href="#pricing" className="hidden min-h-11 items-center px-3 text-sm hover:underline md:inline-flex">Pricing</a>
            <a href="#faq" className="hidden min-h-11 items-center px-3 text-sm hover:underline md:inline-flex">FAQ</a>
            <Link href="/signin/" className="inline-flex min-h-11 items-center px-3 text-sm font-medium hover:underline">Sign in</Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Hero />
        <section id="features" aria-labelledby="f-h" className="scroll-mt-4 py-10">
          <p className="kicker">What is inside</p><h2 id="f-h" className="mt-1 font-display text-3xl font-semibold tracking-tight">A full analytics workspace, not a chat box</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{FEATURES.map((f) => (
            <li key={f.t} className="folio rounded-lg border border-border bg-card p-5"><Glyph name={f.icon} size={22} className="text-signal" /><h3 className="mt-3 font-display text-lg font-semibold">{f.t}</h3><p className="mt-1 text-sm text-muted-foreground">{f.d}</p></li>))}</ul>
        </section>
        <section aria-labelledby="h-h" className="py-10">
          <h2 id="h-h" className="font-display text-3xl font-semibold tracking-tight">From question to shared answer in three steps</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">{STEPS.map(([t, d], i) => (<li key={t} className="rounded-lg border border-border p-5"><span className="font-mono text-sm text-signal">0{i + 1}</span><h3 className="mt-1 font-display text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>))}</ol>
        </section>
        <section id="pricing" aria-labelledby="p-h" className="scroll-mt-4 py-10">
          <p className="kicker">Demo pricing · nothing is charged</p><h2 id="p-h" className="mt-1 font-display text-3xl font-semibold tracking-tight">Plans for one analyst or a whole team</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">{PLANS.map((p) => (
            <li key={p.id} className="folio flex flex-col rounded-lg border border-border bg-card p-5"><h3 className="font-display text-xl font-semibold">{p.id}</h3><p className="mt-1 font-display text-4xl font-semibold">{p.price}<span className="text-sm font-normal text-muted-foreground"> /seat/mo</span></p><p className="text-xs text-muted-foreground">{p.blurb}</p>
              <ul className="mt-3 flex-1 space-y-1 text-sm">{p.feats.map((x) => <li key={x}>✓ {x}</li>)}</ul></li>))}</ul>
        </section>
        <section id="faq" aria-labelledby="q-h" className="scroll-mt-4 py-10">
          <h2 id="q-h" className="font-display text-3xl font-semibold tracking-tight">Questions people ask</h2>
          <div className="mt-4 divide-y divide-border rounded-lg border border-border">{FAQ.map(([q, a]) => (<details key={q} className="group px-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-3 font-medium">{q}<Glyph name="down" className="shrink-0 transition-transform group-open:rotate-180" /></summary><p className="pb-4 text-sm text-muted-foreground">{a}</p></details>))}</div>
        </section>
        <section className="my-10 rounded-lg border-2 border-foreground/80 bg-card p-8 text-center"><h2 className="font-display text-3xl font-semibold tracking-tight">See it with a sample company’s numbers</h2><p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">One click signs you in to a sample workspace with seeded history, a team, alerts and dashboards. No account, no card.</p><div className="mt-5 flex justify-center"><DemoButton /></div></section>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">Built by Akshay Kumar — available for freelance AI &amp; full-stack projects. Open-source (MIT) portfolio demo. All data shown is sample data. <a className="inline-flex min-h-11 min-w-11 items-center underline" href="https://github.com/akshay-official-me/insightboard-ai" target="_blank" rel="noopener noreferrer">Source on GitHub</a></footer>
    </>
  );
}
