import { SiteShell } from "@/components/kit/site-shell";
import { InsightBoard } from "@/components/insightboard";
import { Hero } from "@/components/hero";

export default function Home() {
  return (
    <SiteShell name="InsightBoard AI" tagline="Ask your data in plain English" repo="https://github.com/akshay-official-me/insightboard-ai">
      <Hero />
      <InsightBoard />
    </SiteShell>
  );
}
