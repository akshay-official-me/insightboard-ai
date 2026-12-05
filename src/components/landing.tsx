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
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-3"><Logo /><span className="font-display text-xl font-extrabold tracking-tight">InsightBoard AI</span></Link>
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
        <section id="features" aria-labelledby="f-h" className="scroll-mt-4 py-12">
          <p className="kicker">Contents</p><h2 id="f-h" className="mt-2 max-w-2xl text-4xl leading-[1.05] sm:text-5xl">A whole analytics workspace, bound like a notebook</h2>
          <ol className="cell mt-8 divide-y divide-border px-4 sm:px-7">{FEATURES.map((f, i) => (
            <li key={f.t} className="grid gap-x-6 gap-y-1 py-5 md:grid-cols-[3rem_1fr_1.3fr] md:items-baseline"><span aria-hidden="true" className="kicker">{String(i + 1).padStart(2, "0")}</span><h3 className="flex items-center gap-3 text-xl font-bold"><Glyph name={f.icon} size={20} className="shrink-0 text-signal" />{f.t}</h3><p className="text-sm leading-relaxed text-muted-foreground">{f.d}</p></li>))}</ol>
        </section>
        <section aria-labelledby="h-h" className="py-12">
          <h2 id="h-h" className="text-4xl leading-[1.05]">From question to shared answer in three steps</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">{STEPS.map(([t, d], i) => (<li key={t} className="relative border-t-2 border-foreground pt-4"><span aria-hidden="true" className="font-mono text-sm text-signal">[{i + 1}]</span><h3 className="mt-2 text-2xl font-bold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p></li>))}</ol>
        </section>
        <section id="pricing" aria-labelledby="p-h" className="scroll-mt-4 py-12">
          <p className="kicker">Demo pricing · nothing is charged</p><h2 id="p-h" className="mt-2 text-4xl leading-[1.05]">Plans for one analyst or a whole team</h2>
          <ul className="cell mt-8 grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">{PLANS.map((p) => (
            <li key={p.id} className="flex flex-col p-6"><h3 className="text-xl font-bold">{p.id}</h3><p className="mt-3 text-5xl font-extrabold tracking-tight">{p.price}<span className="text-sm font-normal tracking-normal text-muted-foreground"> /seat/mo</span></p><p className="mt-2 text-sm text-muted-foreground">{p.blurb}</p>
              <ul className="mt-4 flex-1 divide-y divide-dotted divide-border border-t border-border text-sm">{p.feats.map((x) => <li key={x} className="py-2">{x}</li>)}</ul></li>))}</ul>
        </section>
        <section id="faq" aria-labelledby="q-h" className="scroll-mt-4 py-10">
          <h2 id="q-h" className="text-4xl">Questions people ask</h2>
          <div className="cell mt-6 divide-y divide-border">{FAQ.map(([q, a]) => (<details key={q} className="group px-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-3 font-medium">{q}<Glyph name="down" className="shrink-0 transition-transform group-open:rotate-180" /></summary><p className="pb-4 text-sm text-muted-foreground">{a}</p></details>))}</div>
        </section>
        <section className="cell my-12 px-6 py-12 text-center"><h2 className="text-4xl leading-[1.05]">See it with a sample company’s numbers</h2><p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">One click signs you in to a sample workspace with seeded history, a team, alerts and dashboards. No account, no card.</p><div className="mt-5 flex justify-center"><DemoButton /></div></section>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">Built by Akshay Kumar — available for freelance AI &amp; full-stack projects. Open-source (MIT) portfolio demo. All data shown is sample data. <a className="inline-flex min-h-11 min-w-11 items-center underline" href="https://github.com/akshay-official-me/insightboard-ai" target="_blank" rel="noopener noreferrer">Source on GitHub</a></footer>
    </>
  );
}
