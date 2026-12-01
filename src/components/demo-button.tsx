"use client";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/workspace";
import { cn } from "@/lib/cn";

/** One-click demo sign-in: creates the sample session (no account, no network) and opens the workspace. */
export function DemoButton({ className, label = "Open the demo workspace" }: { className?: string; label?: string }) {
  const w = useWorkspace();
  const r = useRouter();
  return (
    <button onClick={() => { w.signIn(); r.push("/app/"); }} data-testid="demo-signin"
      className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/85", className)}>
      {label} <span aria-hidden="true">→</span>
    </button>
  );
}
