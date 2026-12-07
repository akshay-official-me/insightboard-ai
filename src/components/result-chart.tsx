"use client";
import { useEffect, useState } from "react";
import type { ChartSpec } from "@/lib/chart";
import { axisLabel, chartPoints, isMoney, isRankedDates, niceTicks, shortDay } from "@/lib/chart";
import { monthName } from "@/lib/changes";

/** Dependency-free SVG chart (bar or line). The data table beside it carries the exact numbers. */
export function ResultChart({ spec, rows, xLabel, yLabel, compact = false, wide = false }: { spec: ChartSpec; rows: unknown[][]; xLabel: string; yLabel: string; compact?: boolean; wide?: boolean }) {
  const [el, setEl] = useState<SVGSVGElement | null>(null);
  const [width, setWidth] = useState(0);
  // One drawing unit is one screen pixel, so chart text is the same size in every card and on every screen.
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w > 0) setWidth(Math.max(w, 260)); });
    ro.observe(el); return () => ro.disconnect();
  }, [el]);
  const pts = chartPoints(spec, rows);
  const dates = pts.length > 0 && pts.every((p) => /^\d{4}-\d{2}(-\d{2})?/.test(p.label));
  const monthDays = pts.length > 0 && pts.every((p) => /^\d{2}-\d{2}$/.test(p.label));
  const ranked = isRankedDates(pts.map((p) => p.label));
  const type = ranked ? "bar" : spec.type;
  const labels = pts.map((p) => (ranked && /^\d{4}-\d{2}$/.test(p.label) ? monthName(p.label) : dates ? axisLabel(p.label) : monthDays ? shortDay(p.label) : p.label));
  const W = width || (wide ? 1000 : 600), fs = 12, narrow = W < 520, L = 56, T = 22, R = 14;
  const hi = Math.max(...pts.map((p) => p.value), 0);
  const lo = Math.min(...pts.map((p) => p.value), 0);
  const cur = isMoney(yLabel) ? "$" : "";
  const num = (v: number, o: Intl.NumberFormatOptions) => `${v < 0 ? "-" : ""}${cur}${new Intl.NumberFormat("en", { maximumFractionDigits: 2, ...o }).format(Math.abs(v))}`;
  const fmt = (v: number) => num(v, { notation: "compact" });
  const full = (v: number) => num(v, {});
  const label = `${type === "line" ? "Line" : type === "area" ? "Area" : "Bar"} chart of ${yLabel} by ${xLabel}, ${pts.length} points; highest ${fmt(hi)}.`;

  // Names and rankings read best as horizontal bars, in the order of the result.
  if (type === "bar" && (ranked || (!dates && !monthDays))) {
    const longest = Math.max(...labels.map((l) => l.length), 3) * fs * 0.58;
    const stacked = longest > W * 0.34; // long names get their own line instead of being cut off
    const row = stacked ? 52 : 32, height = pts.length * row + 4;
    const left = stacked ? 1 : longest + 14;
    const valueW = Math.max(...pts.map((p) => full(p.value).length), 1) * fs * 0.62 + 10;
    const span = hi - lo || 1, x = (v: number) => left + ((W - left - valueW) * (v - lo)) / span;
    const room = Math.floor(W / (fs * 0.55));
    return (
      <svg ref={setEl} role="img" aria-label={label} viewBox={`0 0 ${W} ${height}`} className="mt-2 h-auto w-full text-muted-foreground">
        {pts.map((p, i) => {
          const top = i * row + 2, barY = stacked ? top + 22 : top + 6, mid = barY + 10 + fs / 3;
          return (<g key={i}>
            <text x={stacked ? 1 : left - 10} y={stacked ? top + 15 : mid} textAnchor={stacked ? "start" : "end"} fontSize={fs} fill="currentColor">{stacked && labels[i].length > room ? <><title>{labels[i]}</title>{labels[i].slice(0, room - 1) + "…"}</> : labels[i]}</text>
            <rect x={Math.min(x(p.value), x(0))} y={barY} width={Math.abs(x(p.value) - x(0))} height={20} rx={1.5} className={p.value === hi ? "fill-signal" : "fill-primary"} />
            <text x={Math.max(x(p.value), x(0)) + 6} y={mid} fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{full(p.value)}</text>
          </g>);
        })}
        <line x1={x(0)} x2={x(0)} y1={0} y2={height} stroke="currentColor" opacity={0.6} />
      </svg>
    );
  }

  const ticks = niceTicks(lo, hi, 4, pts.every((p) => Number.isInteger(p.value)));
  const min = ticks[0], span = ticks[ticks.length - 1] - min || 1;
  const months = dates && pts.every((p) => p.label.length === 7 || p.label.slice(8, 10) === "01");
  const B = months ? 44 : 30, H = narrow ? 230 : wide ? 300 : compact ? 250 : 260;
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / span);
  const iw = W - L - R;
  const step = iw / pts.length;
  const longest = Math.max(...labels.map((l) => l.length), 1) * fs * 0.6;
  const showEvery = Math.max(1, Math.ceil(pts.length / Math.max(1, Math.floor(iw / (longest + 20)))));
  const valued = type === "bar" && pts.length <= (narrow ? 6 : 12);
  const shown = pts.map((_, i) => i).filter((i) => i % showEvery === 0);
  return (
    <svg ref={setEl} role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full text-muted-foreground">
      {ticks.map((v) => (<g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" /><text x={L - 6} y={y(v) + fs / 3} textAnchor="end" fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{fmt(v)}</text></g>))}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.6} />
      {type === "area" && pts.length > 0 && <polygon fill="var(--signal)" opacity={0.08} points={`${L + step / 2},${y(0)} ${pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} ${L + (pts.length - 1) * step + step / 2},${y(0)}`} />}
      {type === "bar" ? pts.map((p, i) => (
        <rect key={i} x={L + i * step + step * 0.15} width={step * 0.7} y={Math.min(y(p.value), y(0))} height={Math.abs(y(p.value) - y(0))} rx={1.5} className={p.value === hi ? "fill-signal" : "fill-primary"} />
      )) : (
        <polyline fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-primary" points={pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} />
      )}
      {type !== "bar" && pts.length <= 40 && pts.map((p, i) => <circle key={i} cx={L + i * step + step / 2} cy={y(p.value)} r={3} className={p.value === hi ? "fill-signal" : "fill-primary"} />)}
      {valued && pts.map((p, i) => <text key={i} x={L + i * step + step / 2} y={Math.min(y(p.value), y(0)) - 5} textAnchor="middle" fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{fmt(p.value)}</text>)}
      {shown.map((i, n) => {
        const half = (labels[i].length * fs * 0.6) / 2;
        const cx = Math.min(L + i * step + step / 2, W - Math.max(half, months ? 16 : 0));
        const year = months && (n === 0 || pts[shown[n - 1]].label.slice(0, 4) !== pts[i].label.slice(0, 4)) ? pts[i].label.slice(0, 4) : null;
        return (<g key={i} fontSize={fs} fill="currentColor" textAnchor="middle">
          <text x={cx} y={H - B + fs + 8}>{labels[i]}</text>
          {year && <text x={cx} y={H - B + fs * 2 + 11} fontWeight={600}>{year}</text>}
        </g>);
      })}
    </svg>
  );
}

/** Render the chart's SVG to a PNG (theme colours inlined, solid background) and download it. */
export async function downloadChartPNG(container: HTMLElement | null, filename: string) {
  const svg = container?.querySelector("svg");
  if (!svg) throw new Error("No chart to export");
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const src = [svg, ...svg.querySelectorAll("*")] as Element[], dst = [clone, ...clone.querySelectorAll("*")] as Element[];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el), d = dst[i] as SVGElement;
    d.style.fill = cs.fill; d.style.stroke = cs.stroke; d.style.color = cs.color; d.style.opacity = cs.opacity;
    d.removeAttribute("class");
  });
  const vb = svg.viewBox.baseVal, scale = 2;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(vb.width * scale)); clone.setAttribute("height", String(vb.height * scale));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const canvas = document.createElement("canvas"); canvas.width = vb.width * scale; canvas.height = vb.height * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor || "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) throw new Error("Could not create the image");
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } finally { URL.revokeObjectURL(url); }
}
