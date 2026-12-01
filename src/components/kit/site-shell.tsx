import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { IconRepo, Logo } from "./icons";

export function SiteShell({ name, tagline, repo, children }: { name: string; tagline: string; repo: string; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="print:hidden sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="border-b-2 border-foreground/80 print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="whitespace-nowrap font-display text-lg font-semibold leading-none tracking-tight sm:text-xl">{name}</p>
              <p className="kicker mt-1 hidden sm:block">{tagline}</p>
            </div>
          </div>
          <nav aria-label="Site" className="flex items-center gap-2">
            <a href={repo} aria-label="GitHub repository" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-muted"><IconRepo /><span className="hidden sm:inline">GitHub</span></a>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-border py-6 print:hidden text-center text-xs text-muted-foreground">
        Built by Akshay Kumar — available for freelance AI &amp; full-stack projects. Open-source (MIT) portfolio demo. All data shown is sample data.
      </footer>
    </>
  );
}
