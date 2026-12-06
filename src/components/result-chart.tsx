"use client";
import { useEffect, useRef, useState } from "react";
import type { ChartSpec } from "@/lib/chart";
import { axisLabel, chartPoints, niceTicks, shortDay } from "@/lib/chart";

/** Dependency-free SVG chart (bar or line). The data table beside it carries the exact numbers. */
export function ResultChart({ spec, rows, xLabel, yLabel, compact = false, wide = false }: { spec: ChartSpec; rows: unknown[][]; xLabel: string; yLabel: string; compact?: boolean; wide?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [narrow, setNarrow] = useState(0);
  // On phones the drawing is sized to the real width, so axis text stays readable instead of shrinking with the viewBox.
  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => { const wpx = Math.round(e.contentRect.width); setNarrow(wpx > 0 && wpx < 520 ? Math.max(wpx, 260) : 0); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const pts = chartPoints(spec, rows);
  const dates = pts.length > 0 && pts.every((p) => /^\d{4}-\d{2}(-\d{2})?/.test(p.label));
  const monthDays = pts.length > 0 && pts.every((p) => /^\d{2}-\d{2}$/.test(p.label));
  const labels = pts.map((p) => (dates ? axisLabel(p.label) : monthDays ? shortDay(p.label) : p.label));
  const W = narrow || (wide ? 1280 : 640), fs = narrow ? 12 : compact ? 17 : 11, L = narrow ? 52 : compact ? 70 : 56, T = 22, R = 12;
  const hi = Math.max(...pts.map((p) => p.value), 0);
  const lo = Math.min(...pts.map((p) => p.value), 0);
  const fmt = (v: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(v);
  const full = (v: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(v);
  const label = `${spec.type === "line" ? "Line" : spec.type === "area" ? "Area" : "Bar"} chart of ${yLabel} by ${xLabel}, ${pts.length} points; highest ${fmt(hi)}.`;

  // Named categories read best as horizontal bars: full names on the left, the value at the end of each bar.
  if (spec.type === "bar" && !dates && !monthDays) {
    const row = fs * 2.6, height = pts.length * row + 4;
    const room = Math.floor((W * (narrow ? 0.42 : 0.36)) / (fs * 0.56));
    const names = labels.map((l) => (l.length > room ? l.slice(0, room - 1).trimEnd() + "…" : l));
    const left = Math.max(...names.map((n) => n.length), 3) * fs * 0.56 + 14;
    const valueW = Math.max(...pts.map((p) => full(p.value).length), 1) * fs * 0.62 + 10;
    const span = hi - lo || 1, x = (v: number) => left + ((W - left - valueW) * (v - lo)) / span;
    return (
      <svg ref={svgRef} role="img" aria-label={label} viewBox={`0 0 ${W} ${height}`} className="mt-2 h-auto w-full text-muted-foreground">
        {pts.map((p, i) => {
          const top = i * row + 2;
          return (<g key={i}>
            <text x={left - 10} y={top + row / 2 + fs / 3} textAnchor="end" fontSize={fs} fill="currentColor"><title>{labels[i]}</title>{names[i]}</text>
            <rect x={Math.min(x(p.value), x(0))} y={top + row * 0.18} width={Math.abs(x(p.value) - x(0))} height={row * 0.64} rx={1.5} className={p.value === hi ? "fill-signal" : "fill-primary"} />
            <text x={Math.max(x(p.value), x(0)) + 6} y={top + row / 2 + fs / 3} fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{full(p.value)}</text>
          </g>);
        })}
        <line x1={x(0)} x2={x(0)} y1={0} y2={height} stroke="currentColor" opacity={0.6} />
      </svg>
    );
  }

  const ticks = niceTicks(lo, hi, 4, pts.every((p) => Number.isInteger(p.value)));
  const min = ticks[0], span = ticks[ticks.length - 1] - min || 1;
  const B = fs + 18, H = narrow ? 230 : wide ? 340 : compact ? 300 : 260;
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / span);
  const iw = W - L - R;
  const step = iw / pts.length;
  const longest = Math.max(...labels.map((l) => l.length), 1) * fs * 0.6;
  const showEvery = Math.max(1, Math.ceil(pts.length / Math.max(1, Math.floor(iw / (longest + 24)))));
  const valued = spec.type === "bar" && pts.length <= (narrow ? 6 : 12);
  return (
    <svg ref={svgRef} role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full text-muted-foreground">
      {ticks.map((v) => (<g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" /><text x={L - 6} y={y(v) + fs / 3} textAnchor="end" fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{fmt(v)}</text></g>))}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.6} />
      {spec.type === "area" && pts.length > 0 && <polygon fill="var(--signal)" opacity={0.08} points={`${L + step / 2},${y(0)} ${pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} ${L + (pts.length - 1) * step + step / 2},${y(0)}`} />}
      {spec.type === "bar" ? pts.map((p, i) => (
        <rect key={i} x={L + i * step + step * 0.15} width={step * 0.7} y={Math.min(y(p.value), y(0))} height={Math.abs(y(p.value) - y(0))} rx={1.5} className={p.value === hi ? "fill-signal" : "fill-primary"} />
      )) : (
        <polyline fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-primary" points={pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} />
      )}
      {spec.type !== "bar" && pts.length <= 40 && pts.map((p, i) => <circle key={i} cx={L + i * step + step / 2} cy={y(p.value)} r={3} className={p.value === hi ? "fill-signal" : "fill-primary"} />)}
      {valued && pts.map((p, i) => <text key={i} x={L + i * step + step / 2} y={Math.min(y(p.value), y(0)) - 5} textAnchor="middle" fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{fmt(p.value)}</text>)}
      {labels.map((l, i) => {
        if (i % showEvery !== 0) return null;
        const cx = L + i * step + step / 2;
        const start = i === 0 && spec.type !== "bar";
        return <text key={i} fontSize={fs} fill="currentColor" textAnchor={start ? "start" : "middle"} x={start ? cx - step / 2 : cx} y={H - B + fs + 8}>{l}</text>;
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
