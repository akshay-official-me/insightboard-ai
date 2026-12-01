import { SiteShell } from "@/components/kit/site-shell";
import { InsightBoard } from "@/components/insightboard";

export default function Home() {
  return (
    <SiteShell name="InsightBoard AI" tagline="Ask your data in plain English" repo="https://github.com/akshay-official-me/insightboard-ai">
      <h1 className="text-3xl font-bold tracking-tight print:hidden">Your AI data analyst: ask in plain English</h1>
      <p className="mt-2 mb-8 max-w-2xl text-muted-foreground print:hidden">Stop waiting on reports. Upload a CSV, ask a question, and the AI agent gives you a chart, a table and the SQL, computed locally with DuckDB in your browser.</p>
      <InsightBoard />
    </SiteShell>
  );
}
