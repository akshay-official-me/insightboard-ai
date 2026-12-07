"use client"; // On purpose: as a server tree this page arrives in lazy pieces, which intermittently broke hydration (React #418).
import type { ReactNode } from "react";
import type { Entry } from "@/lib/landing-data";
import Link from "next/link";
import { Hero } from "@/components/hero";
import { DemoButton } from "@/components/demo-button";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";
import { ShareRedirect } from "./share-redirect";

const NOTES: [string, string][] = [
  ["Every answer can be checked", "It ships with its SQL, the tables and columns it read, and a plain confidence label with reasons. Edit the SQL and run it again."],
  ["Your data stays in the tab", "DuckDB runs in your browser. CSVs are not uploaded; an optional AI key sees column names and three sample rows only."],
  ["Questions are kept, not lost", "Save one to the library, pin its chart to a board, or share a link that holds the SQL and never the data."],
  ["Changes find you", "Pick a metric and a limit. Breaches are checked locally and land in your notifications, with the biggest contributor."],
  ["Made for more than one person", "Roles, a searchable audit log with CSV export, and scoped keys you can revoke."],
];
const FAQ = [
  ["Do I need an API key?", "No. Demo mode answers recorded questions on the sample data with real numbers computed live. Add your own OpenAI, Anthropic or Gemini key to ask anything."],
  ["Is my data uploaded anywhere?", "No. Files are parsed and queried inside the browser tab. With your own key, only column names and three sample rows per table go to your provider."],
  ["Can the AI invent numbers?", "It writes SQL, DuckDB computes the numbers. The SQL passes an allow-list guard first and is always shown."],
  ["Is this a real product?", "It is a working portfolio demo by Akshay Kumar. Teams, billing, connectors and invoices are sample screens: nothing is charged or sent."],
];

/** A section of the page: its heading sits in the margin, like a note beside ruled paper. */
function Spread({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="grid scroll-mt-4 gap-6 border-t-2 border-foreground py-12 lg:grid-cols-[17rem_1fr] lg:gap-12">
      <div><h2 className="text-3xl leading-[1.08]">{title}</h2>{note && <p className="kicker mt-3">{note}</p>}</div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Landing({ entries }: { entries: Entry[] }) {
  return (
    <>
      <ShareRedirect />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-4">
        <Link href="/" className="flex min-h-11 items-center gap-3"><Logo /><span className="font-display text-lg font-extrabold tracking-tight">InsightBoard <span className="hidden sm:inline">AI</span></span></Link>
        <div className="flex items-center gap-2">
          <Link href="/signin/" className="inline-flex min-h-11 items-center px-3 text-sm font-medium underline underline-offset-4">Sign in</Link>
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-8">
        <Hero entries={entries} />
        <div className="mt-14">
          <Spread id="features" title="What stays on the page" note="Bring a CSV, ask, keep the answer">
            <dl className="gap-x-10 md:columns-2">{NOTES.map(([t, d]) => (
              <div key={t} className="mb-6 break-inside-avoid"><dt className="text-lg font-bold leading-snug">{t}</dt><dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</dd></div>))}</dl>
          </Spread>
          <Spread id="pricing" title="Plans for one analyst or a whole team" note="Demo pricing · nothing is charged">
            <table className="w-full text-left">
              <caption className="sr-only">Demo plans and what each includes</caption>
              <thead className="sr-only"><tr><th scope="col">Plan</th><th scope="col">Includes</th><th scope="col">Price per seat per month</th></tr></thead>
              <tbody>{PLANS.map((p) => (
                <tr key={p.id} className="border-b border-border align-baseline first:border-t">
                  <th scope="row" className="w-20 py-4 pr-3 text-xl font-bold sm:w-28">{p.id}</th>
                  <td className="py-4 pr-3 text-sm"><span className="block font-medium">{p.blurb}</span><span className="text-muted-foreground">{p.feats.join(" · ")}</span></td>
                  <td className="whitespace-nowrap py-4 text-right text-2xl font-extrabold sm:text-3xl">{p.price}<span className="sr-only"> per seat per month</span></td>
                </tr>))}</tbody>
            </table>
            <p className="kicker mt-3">Prices are per seat, per month</p>
          </Spread>
          <Spread id="faq" title="Questions people ask">
            <dl>{FAQ.map(([q, a]) => (<div key={q} className="border-b border-border py-4 first:pt-0"><dt className="font-bold">{q}</dt><dd className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{a}</dd></div>))}</dl>
          </Spread>
        </div>
        <section aria-label="Try it" className="flex flex-col items-start gap-4 border-t-2 border-foreground py-12 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl text-2xl font-bold leading-snug">One click opens a sample company’s notebook. No account, no card.</p><DemoButton />
        </section>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">Built by Akshay Kumar — available for freelance AI &amp; full-stack projects. Open-source (MIT) portfolio demo. All data shown is sample data. <a className="inline-flex min-h-11 min-w-11 items-center underline" href="https://github.com/akshay-official-me/insightboard-ai" target="_blank" rel="noopener noreferrer">Source on GitHub</a></footer>
    </>
  );
}
