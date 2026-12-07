import { Landing } from "@/components/landing";
import { entries } from "@/lib/landing-data";
export default function Home() { return <Landing entries={entries()} />; }
