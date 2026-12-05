import type { SVGProps } from "react";
// Custom 20px line icons, 1.6 stroke, drawn on a 20 grid to match the ledger look. Decorative by default.
const base = (p: SVGProps<SVGSVGElement>) => ({ width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const, "aria-hidden": true, focusable: false, ...p });
export const Logo = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ width: 30, height: 30, viewBox: "0 0 30 30", ...p })} strokeWidth={1.8}>
    <rect x="3" y="1.5" width="25.5" height="27" rx="5" fill="var(--primary)" stroke="none" />
    <path d="M1 8h5M1 15h5M1 22h5" stroke="var(--foreground)" strokeLinecap="round" />
    <rect x="9" y="17" width="4" height="6" fill="var(--primary-foreground)" stroke="none" /><rect x="15" y="13" width="4" height="10" fill="var(--primary-foreground)" stroke="none" /><rect x="21" y="7" width="4" height="16" fill="var(--marker)" stroke="none" />
  </svg>
);
export const IconSun = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="10" cy="10" r="3.2" /><path d="M10 2v2.2M10 15.8V18M2 10h2.2M15.8 10H18M4.4 4.4l1.5 1.5M14.1 14.1l1.5 1.5M15.6 4.4l-1.5 1.5M5.9 14.1l-1.5 1.5" /></svg>;
export const IconMoon = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M16.5 11.6A6.8 6.8 0 018.4 3.5a6.8 6.8 0 108.1 8.1z" strokeLinejoin="round" /></svg>;
export const IconClose = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5 5l10 10M15 5L5 15" /></svg>;
export const IconLock = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="4" y="9" width="12" height="8" /><path d="M7 9V6.5a3 3 0 016 0V9" /></svg>;
export const IconRepo = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="6" cy="4.5" r="1.8" /><circle cx="6" cy="15.5" r="1.8" /><circle cx="14" cy="8" r="1.8" /><path d="M6 6.3v7.4M14 9.8c0 3-8 1.5-8 4" /></svg>;
export const IconUpload = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M10 13V3.5M6 7l4-4 4 4M3 13.5V17h14v-3.5" /></svg>;
export const IconSpark = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 14l4-5 3 3 4-6 4 4" strokeLinejoin="round" /></svg>;
export const IconPin = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M7 3h6l-.8 5 2.3 3H5.5l2.3-3L7 3zM10 11v6" strokeLinejoin="round" /></svg>;
/** Empty-state art: a ghost bar chart on graph paper with a dashed trend and a single highlighted bar. */
export function EmptyArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 84" className={className} role="presentation" aria-hidden focusable={false} fill="none">
      <g stroke="var(--chart-grid)" strokeWidth="1">{[14, 30, 46, 62].map((y) => <path key={y} d={`M8 ${y}H152`} />)}</g>
      <path d="M8 74H152" stroke="var(--foreground)" strokeWidth="1.4" />
      {[[20, 38], [44, 26], [68, 44], [92, 20], [116, 32]].map(([x, h], i) => <rect key={x} x={x} y={74 - h} width="16" height={h} fill={i === 3 ? "var(--signal)" : "none"} stroke={i === 3 ? "var(--signal)" : "var(--muted-foreground)"} strokeDasharray={i === 3 ? "0" : "3 3"} strokeWidth="1.3" />)}
      <path d="M28 40l24-12 24 18 24-24 24 12" stroke="var(--foreground)" strokeWidth="1.4" strokeDasharray="2 4" strokeLinecap="round" />
    </svg>
  );
}
