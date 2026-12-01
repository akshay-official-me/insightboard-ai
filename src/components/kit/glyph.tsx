import type { SVGProps } from "react";
// Custom 20px line glyphs (square caps, 1.6 stroke) for the app shell. One drawing language with the Ledger logo.
const P: Record<string, string> = {
  home: "M3 9.5L10 3l7 6.5V17H3zM8 17v-5h4v5",
  ask: "M3 4h14v9H9l-4 3.5V13H3zM7 8h6M7 10.5h3.5",
  library: "M4 3v14M8 3v14M12.5 4l3.5 13M3 17h14",
  boards: "M3 3h6v7H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 12h6v5H3z",
  watch: "M10 4.5C5.5 4.5 2.5 10 2.5 10s3 5.5 7.5 5.5 7.5-5.5 7.5-5.5-3-5.5-7.5-5.5zM10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  data: "M4 5c0-1.1 2.7-2 6-2s6 .9 6 2-2.7 2-6 2-6-.9-6-2zM4 5v10c0 1.1 2.7 2 6 2s6-.9 6-2V5M4 10c0 1.1 2.7 2 6 2s6-.9 6-2",
  chart: "M3 17h14M5.5 14V9M9 14V5M12.5 14v-3.5M16 14V7.5",
  clock: "M10 17.5a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM10 6v4.5l3 1.8",
  team: "M7.5 9a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM2.5 17c0-3 2.2-5 5-5s5 2 5 5M13 4.2a2.6 2.6 0 010 5M14.5 12.2c1.8.5 3 2.2 3 4.8",
  plug: "M7 3v4M13 3v4M5 7h10v3a5 5 0 01-10 0zM10 15v2.5",
  card: "M2.5 5h15v10h-15zM2.5 8.5h15M5.5 12.5h3",
  gear: "M10 12.7a2.7 2.7 0 100-5.4 2.7 2.7 0 000 5.4zM10 2.5l1.2 2 2.3-.5.8 2.2 2.2.8-.5 2.3 2 1.2-2 1.2.5 2.3-2.2.8-.8 2.2-2.3-.5-1.2 2-1.2-2-2.3.5-.8-2.2-2.2-.8.5-2.3-2-1.2 2-1.2-.5-2.3 2.2-.8.8-2.2 2.3.5z",
  bell: "M5 14.5V9a5 5 0 0110 0v5.5l1.5 1.5h-13zM8.2 18a2 2 0 003.6 0",
  search: "M9 15.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM14 14l3.5 3.5",
  menu: "M3 5.5h14M3 10h14M3 14.5h14",
  plus: "M10 4v12M4 10h12",
  check: "M4 10.5l4 4 8-9",
  down: "M5 8l5 5 5-5",
  download: "M10 3v10M6 9.5l4 4 4-4M3.5 16.5h13",
  share: "M14 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM6 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM14 18a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM8.2 8.4l3.6-2M8.2 11.6l3.6 2",
  trash: "M4 6h12M8 6V3.5h4V6M5.5 6l.8 11h7.4l.8-11M8.5 9v5M11.5 9v5",
  star: "M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z",
  refresh: "M16.5 8A6.5 6.5 0 005 6.2M3.5 3.5V7H7M3.5 12A6.5 6.5 0 0015 13.8M16.5 16.5V13H13",
  edit: "M3 17l.8-3.6L13.5 3.7a1.6 1.6 0 012.3 0l.5.5a1.6 1.6 0 010 2.3L6.6 16.2zM11.5 5.7l2.8 2.8",
  key: "M7 13a4 4 0 110-8 4 4 0 010 8zM10 9.5h7.5M14.5 9.5V12.5M17 9.5V11.5",
  out: "M8 3.5H4v13h4M12 6.5l3.5 3.5L12 13.5M7.5 10h8",
  sun: "M10 13.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4",
  moon: "M16.5 11.6A6.8 6.8 0 018.4 3.5a6.8 6.8 0 108.1 8.1z",
  filter: "M3 4.5h14l-5.5 6.5v5l-3-1.8V11z",
  warn: "M10 3l8 14H2zM10 8.5v4M10 14.5v.5",
  close: "M5 5l10 10M15 5L5 15",
  stop: "M5.5 5.5h9v9h-9z",
  spark: "M10 2.5l1.6 5 5 1.6-5 1.6L10 15.7l-1.6-5-5-1.6 5-1.6z",
  lock: "M4 9h12v8H4zM7 9V6.5a3 3 0 016 0V9",
  arrow: "M4 10h12M11 5l5 5-5 5",
};
export type GlyphName = keyof typeof P;
export function Glyph({ name, size = 18, ...p }: { name: GlyphName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return <svg viewBox="0 0 20 20" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false" {...p}><path d={P[name]} /></svg>;
}
