"use client";
import type { ChartSpec } from "@/lib/chart";
import { chartPoints } from "@/lib/chart";

/** Dependency-free SVG chart (bar or line). The data table beside it carries the exact numbers. */
export function ResultChart({ spec, rows, xLabel, yLabel }: { spec: ChartSpec; rows: unknown[][]; xLabel: string; yLabel: string }) {
  const pts = chartPoints(spec, rows);
  const W = 640, H = 260, L = 56, B = 56, T = 12, R = 12;
  const max = Math.max(...pts.map((p) => p.value), 0) || 1;
  const min = Math.min(...pts.map((p) => p.value), 0);
  const span = max - min || 1;
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / span);
  const iw = W - L - R;
  const step = iw / pts.length;
  const fmt = (v: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(v);
  const label = `${spec.type === "line" ? "Line" : "Bar"} chart of ${yLabel} by ${xLabel}, ${pts.length} points; highest ${fmt(max)}.`;
  const showEvery = Math.ceil(pts.length / 10);
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full text-muted-foreground">
      {[0, 0.5, 1].map((t) => { const v = min + span * t; return (<g key={t}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" opacity={0.2} /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="currentColor">{fmt(v)}</text></g>); })}
      {spec.type === "bar" ? pts.map((p, i) => (
        <rect key={i} x={L + i * step + step * 0.15} width={step * 0.7} y={Math.min(y(p.value), y(0))} height={Math.abs(y(p.value) - y(0))} rx={3} className="fill-primary" />
      )) : (
        <polyline fill="none" strokeWidth={2.5} className="stroke-primary" points={pts.map((p, i) => `${L + i * step + step / 2},${y(p.value)}`).join(" ")} />
      )}
      {spec.type === "line" && pts.map((p, i) => <circle key={i} cx={L + i * step + step / 2} cy={y(p.value)} r={3} className="fill-primary" />)}
      {pts.map((p, i) => i % showEvery === 0 && (
        <text key={i} fontSize="11" fill="currentColor" textAnchor="end" transform={`translate(${L + i * step + step / 2},${H - B + 14}) rotate(-35)`}>{p.label.length > 14 ? p.label.slice(0, 13) + "…" : p.label}</text>
      ))}
    </svg>
  );
}
