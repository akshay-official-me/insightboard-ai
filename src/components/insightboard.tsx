"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { ResultChart } from "@/components/result-chart";
import { useAISettings } from "@/lib/ai-settings";
import { tableNameFromFile, toCSV } from "@/lib/csv";
import { suggestChart } from "@/lib/chart";
import { RECORDED, SAMPLE_TABLE, SAMPLE_URL, findRecorded } from "@/lib/demo";
import { loadCSV, runSQL, type QueryResult } from "@/lib/duck";
import { generateSQL, type Schema } from "@/lib/nlsql";
import { addSaved, loadSaved, persistSaved, removeSaved, type SavedQuestion } from "@/lib/saved";

type Run = { question: string; sql: string; explanation: string; result: QueryResult; source: "recorded" | "ai" };
const MAX_CSV_BYTES = 50 * 1024 * 1024;

export function InsightBoard() {
  const ai = useAISettings();
  const [schema, setSchema] = useState<Schema | null>(null);
  const [status, setStatus] = useState("Loading sample data…");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<SavedQuestion[]>([]);
  const [isSample, setIsSample] = useState(true);
  const started = useRef(false);

  const updateSaved = (next: SavedQuestion[]) => { setSaved(next); persistSaved(localStorage, next); };

  const ingest = useCallback(async (table: string, text: string, sample: boolean) => {
    setError(""); setRun(null); setStatus("Loading data into DuckDB (in your browser)…");
    try { const sc = await loadCSV(table, text); setSchema(sc); setIsSample(sample); setStatus(""); return sc; }
    catch (e) { setStatus(""); setError(`Could not read that CSV: ${(e as Error).message}`); return null; }
  }, []);

  // The 33 MB DuckDB engine is only fetched on the first interaction (or when a question is asked), so the page itself stays light.
  const loading = useRef<Promise<Schema | null> | null>(null);
  const loadSample = useCallback(() => {
    loading.current ??= (async () => { const t = await (await fetch(SAMPLE_URL)).text(); return ingest(SAMPLE_TABLE, t, true); })().catch((e) => { setStatus(""); setError(String(e)); loading.current = null; return null; });
    return loading.current;
  }, [ingest]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setSaved(loadSaved(localStorage));
    const evs = ["pointerdown", "keydown", "touchstart", "wheel", "focusin"] as const;
    const go = () => { evs.forEach((e) => window.removeEventListener(e, go)); void loadSample(); };
    evs.forEach((e) => window.addEventListener(e, go, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, go));
  }, [loadSample]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_CSV_BYTES) { setError("File is over 50 MB: please use a smaller CSV."); return; }
    await ingest(tableNameFromFile(f.name), await f.text(), false);
  };

  const ask = async (qText: string) => {
    const text = qText.trim();
    if (!text) return;
    setError(""); setBusy(true); setQuestion(text);
    try {
      const sc = schema ?? (await loadSample());
      if (!sc) throw new Error("The sample data could not be loaded. Reload the page and try again.");
      if (ai.config) {
        const a = await generateSQL(ai.config, text, sc, async (sql) => { await runSQL(sql); });
        setRun({ question: text, ...a, result: await runSQL(a.sql), source: "ai" });
      } else {
        const rec = isSample ? findRecorded(text) : undefined;
        if (!rec) throw new Error(isSample ? "Demo mode only answers the recorded questions. Pick one below, or switch to “Use my own key” to ask anything." : "Demo mode only works on the bundled sample data. Add your own API key to ask questions about your CSV.");
        setRun({ question: text, sql: rec.sql, explanation: rec.explanation, result: await runSQL(rec.sql), source: "recorded" });
      }
    } catch (e) { setError((e as Error).message); setRun(null); }
    finally { setBusy(false); }
  };

  const chart = useMemo(() => (run ? suggestChart(run.result.columns, run.result.rows) : null), [run]);
  const download = () => {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([toCSV(run.result.columns, run.result.rows)], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "insightboard-result.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const fmt = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en").format(v) : v === null ? "" : String(v));
    const mySaved = saved.filter((s) => s.table === schema?.table);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">1. Your data</h2>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {status || (schema ? `${schema.table}: ${schema.rowCount.toLocaleString("en")} rows, ${schema.columns.length} columns${isSample ? " (sample sales data)" : ""}` : "Sample sales data loads (in your browser) when you start using the page.")}
              </p>
            </div>
            <label className="cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-muted focus-within:ring-2 focus-within:ring-primary">
              Upload CSV
              <input type="file" accept=".csv,text/csv" className="sr-only" aria-label="Upload CSV file" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Your file is read and queried entirely in this browser tab. It is never uploaded. With your own key, only the column names and 3 sample rows go to your chosen AI provider.</p>
          {schema && <p className="mt-3 flex flex-wrap gap-1.5">{schema.columns.map((c) => <Badge key={c.name}>{c.name} · {c.type.toLowerCase()}</Badge>)}</p>}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold">2. Ask a question</h2>
          <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void ask(question); }}>
            <label className="sr-only" htmlFor="q">Your question</label>
            <input id="q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. Which region earns the most revenue?" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            <Button type="submit" disabled={busy || !question.trim()}>{busy ? "Thinking…" : "Ask"}</Button>
          </form>
          {isSample && !ai.config && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">Demo mode: recorded questions on the sample data</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {RECORDED.map((r) => <Button key={r.id} variant="outline" className="!px-3 !py-1.5 text-xs" disabled={busy} onClick={() => void ask(r.question)}>{r.question}</Button>)}
              </div>
            </div>
          )}
          {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>}
        </Card>

        {run && (
          <Card aria-live="polite" data-testid="result">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{run.question}</h2>
              <Badge>{run.source === "recorded" ? "Recorded demo run" : "AI-generated"}</Badge>
            </div>
            <p className="mt-2 text-sm">{run.explanation}</p>
            {chart && <div className="mt-4"><ResultChart spec={chart} rows={run.result.rows} xLabel={run.result.columns[chart.x]} yLabel={run.result.columns[chart.y]} /></div>}
            <div className="mt-4 max-h-80 overflow-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Query result</caption>
                <thead className="sticky top-0 bg-muted"><tr>{run.result.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 font-medium">{c}</th>)}</tr></thead>
                <tbody>{run.result.rows.map((r, i) => <tr key={i} className="border-t border-border">{r.map((v, j) => <td key={j} className="px-3 py-1.5 tabular-nums">{fmt(v)}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{run.result.rows.length} row{run.result.rows.length === 1 ? "" : "s"} (max 1,000 shown)</p>
            <details className="mt-3"><summary className="cursor-pointer text-sm font-medium">Show the SQL</summary><pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap">{run.sql}</pre></details>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => schema && updateSaved(addSaved(saved, run.question, schema.table))}>Save question</Button>
              <Button variant="outline" onClick={download}>Download CSV</Button>
            </div>
          </Card>
        )}
      </div>

      <aside className="space-y-6">
        <AIModePanel />
        <Card>
          <h2 className="text-lg font-semibold">Saved questions</h2>
          {mySaved.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing saved yet. Questions (never data or keys) are stored in this browser only.</p> : (
            <ul className="mt-2 space-y-2">
              {mySaved.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-2 text-sm">
                  <button className="text-left underline-offset-2 hover:underline" onClick={() => void ask(s.question)}>{s.question}</button>
                  <button className="shrink-0 text-xs text-muted-foreground hover:text-foreground" aria-label={`Remove saved question: ${s.question}`} onClick={() => updateSaved(removeSaved(saved, s.id))}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
