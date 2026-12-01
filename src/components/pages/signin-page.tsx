"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/kit/icons";
import { Button } from "@/components/kit/ui";
import { DemoButton } from "@/components/demo-button";
import { inputCls } from "@/components/kit/primitives";
import { useWorkspace } from "@/lib/workspace";

export function SignInPage() {
  const w = useWorkspace();
  const r = useRouter();
  const [email, setEmail] = useState("");
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex min-h-11 items-center gap-3"><Logo /><span className="font-display text-xl font-semibold">InsightBoard AI</span></Link>
      <div className="folio rounded-lg border border-border bg-card p-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">This is a demo: there are no real accounts or passwords. Nothing you type leaves your browser.</p>
        <DemoButton className="mt-5 w-full" label="Continue as the demo user (Priya Raman)" />
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use any email<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={(e) => { e.preventDefault(); if (!ok) return; const n = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); w.signIn({ name: n, email: email.trim(), role: "Admin", title: "Guest" }); r.push("/app/"); }}>
          <label htmlFor="em" className="kicker">Work email</label>
          <input id="em" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1 w-full`} placeholder="you@company.example" />
          <Button type="submit" variant="outline" className="mt-3 w-full" disabled={!ok}>Sign in with email</Button>
        </form>
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">Sample company: Harbourline Supply Co. All data is invented.</p>
    </main>
  );
}
