"use client";
import { useEffect, useState } from "react";
import { profileTable, type ColumnProfile } from "@/lib/profile";
import type { Schema } from "@/lib/nlsql";

export function ProfilePanel({ schema }: { schema: Schema }) {
  const [rows, setRows] = useState<ColumnProfile[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    profileTable(schema).then((r) => live && setRows(r)).catch((e) => live && setErr((e as Error).message));
    return () => { live = false; };
  }, [schema]);
  const n = (v: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(v);
  if (err) return <p role="alert" className="text-sm">Could not profile this table: {err}</p>;
  if (!rows) return <p className="text-sm text-muted-foreground" role="status">Profiling…</p>;
  const flagged = rows.filter((r) => r.nulls > 0 || (r.outliers ?? 0) > 0);
  return (
    <div>
      <p className="text-sm" data-testid="profile-summary">{schema.rowCount.toLocaleString("en")} rows, {rows.length} columns. {flagged.length === 0 ? "No missing values or outliers found." : `${flagged.length} column${flagged.length === 1 ? "" : "s"} with missing values or outliers: ${flagged.map((f) => f.name).join(", ")}.`}</p>
      <div tabIndex={0} role="region" aria-label="Column profile table" className="mt-2 max-h-96 overflow-auto rounded-lg border border-border">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">Column profile for {schema.table}</caption>
          <thead className="sticky top-0 bg-muted"><tr>{["Column", "Type", "Missing", "Distinct", "Min", "Max", "Mean", "Outliers"].map((h) => <th key={h} scope="col" className="px-2 py-1.5 font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.name} className="border-t border-border">
              <th scope="row" className="px-2 py-1.5 font-medium">{r.name}</th><td className="px-2 py-1.5">{r.type.toLowerCase()}</td>
              <td className="px-2 py-1.5 tabular-nums">{r.nulls ? <strong>{n(r.nulls)}</strong> : 0}</td><td className="px-2 py-1.5 tabular-nums">{n(r.distinct)}</td>
              <td className="max-w-28 truncate px-2 py-1.5" title={r.min}>{r.min}</td><td className="max-w-28 truncate px-2 py-1.5" title={r.max}>{r.max}</td>
              <td className="px-2 py-1.5 tabular-nums">{r.mean === undefined ? "" : n(r.mean)}</td><td className="px-2 py-1.5 tabular-nums">{r.outliers === undefined ? "" : r.outliers ? <strong>{n(r.outliers)}</strong> : 0}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Outliers use the 1.5 x IQR rule. Computed in your browser.</p>
    </div>
  );
}
