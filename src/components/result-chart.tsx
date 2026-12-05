"use client";
import { useEffect, useRef, useState } from "react";
import type { ChartSpec } from "@/lib/chart";
import { axisLabel, chartPoints } from "@/lib/chart";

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
  const labels = pts.map((p) => (dates ? axisLabel(p.label) : p.label.length > 14 ? p.label.slice(0, 13) + "…" : p.label));
  const W = narrow || (wide ? 1280 : 640), fs = narrow ? 12 : compact ? 17 : 11, L = narrow ? 52 : compact ? 70 : 56, T = 12, R = 12;
  const longest = Math.max(...labels.map((l) => l.length), 1) * fs * 0.6;
  // Dates are thinned instead of tilted; category names tilt only when they would collide.
  const rotate = !dates && longest > ((W - L - R) / Math.max(pts.length, 1)) - 4;
  const B = rotate ? Math.ceil(longest * 0.58) + fs + 8 : fs + 18, H = (narrow ? 230 : wide ? 340 : compact ? 300 : 260) + (rotate ? 24 : 0);
  const max = Math.max(...pts.map((p) => p.value), 0) || 1;
  const min = Math.min(...pts.map((p) => p.value), 0);
  const span = max - min || 1;
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / span);
  const iw = W - L - R;
  const step = iw / pts.length;
  const fmt = (v: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(v);
  const label = `${spec.type === "line" ? "Line" : spec.type === "area" ? "Area" : "Bar"} chart of ${yLabel} by ${xLabel}, ${pts.length} points; highest ${fmt(max)}.`;
  const showEvery = Math.max(1, Math.ceil(dates ? pts.length / Math.floor(iw / (longest + 24)) : pts.length / 10));
  return (
    <svg ref={svgRef} role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full text-muted-foreground">
      {[0, 0.5, 1].map((t) => { const v = min + span * t; return (<g key={t}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" /><text x={L - 6} y={y(v) + fs / 3} textAnchor="end" fontSize={fs} fill="currentColor" fontFamily="var(--f-code), monospace">{fmt(v)}</text></g>); })}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.6} />
      {spec.type === "area" && pts.length > 0 && <polygon fill="var(--signal)" opacity={0.08} points={`${L + step / 2},${y(0)} ${pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} ${L + (pts.length - 1) * step + step / 2},${y(0)}`} />}
      {spec.type === "bar" ? pts.map((p, i) => (
        <rect key={i} x={L + i * step + step * 0.15} width={step * 0.7} y={Math.min(y(p.value), y(0))} height={Math.abs(y(p.value) - y(0))} rx={1.5} className={p.value === max ? "fill-signal" : "fill-primary"} />
      )) : (
        <polyline fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-primary" points={pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} />
      )}
      {spec.type !== "bar" && pts.length <= 40 && pts.map((p, i) => <circle key={i} cx={L + i * step + step / 2} cy={y(p.value)} r={3} className={p.value === max ? "fill-signal" : "fill-primary"} />)}
      {labels.map((l, i) => {
        if (i % showEvery !== 0) return null;
        const cx = L + i * step + step / 2;
        return rotate
          ? <text key={i} fontSize={fs} fill="currentColor" textAnchor="end" transform={`translate(${cx},${H - B + fs + 3}) rotate(-35)`}>{l}</text>
          : <text key={i} fontSize={fs} fill="currentColor" textAnchor={dates && i === 0 ? "start" : "middle"} x={dates && i === 0 ? cx - step / 2 : cx} y={H - B + fs + 8}>{l}</text>;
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
