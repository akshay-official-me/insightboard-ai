"use client";
/* eslint-disable react-hooks/set-state-in-effect -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { ErrorBox, PageHeader, Skeleton, inputCls } from "@/components/kit/primitives";
import { ResultChart, downloadChartPNG } from "@/components/result-chart";
import { Streamed } from "@/components/app/stream";
import { useAISettings } from "@/lib/ai-settings";
import { toCSV } from "@/lib/csv";
import { chartChoices, suggestChart, type ChartSpec } from "@/lib/chart";
import { DATASETS, datasetByTable, findRecordedIn } from "@/lib/datasets";
import { cancelQuery, runSQL, type QueryResult } from "@/lib/duck";
import { explainResult, headline } from "@/lib/insights";
import { explainWithAI, generateSQL } from "@/lib/nlsql";
import { scoreConfidence } from "@/lib/confidence";
import { extractSources } from "@/lib/sources";
import { useWorkspace } from "@/lib/workspace";

type Run = { question: string; sql: string; explanation: string; result: QueryResult; source: "recorded" | "ai" | "sql"; recordedId?: string; ms: number; table: string };
const SQL_PLACEHOLDER = "SELECT region, ROUND(SUM(units * unit_price), 2) AS revenue\nFROM sales\nGROUP BY region\nORDER BY revenue DESC";
const TYPE_LABEL: Record<ChartSpec["type"], string> = { bar: "Bar", line: "Line", area: "Area" };
const LEVEL = { high: "High", medium: "Medium", low: "Low" } as const;
const SOURCE_LABEL = { recorded: "Recorded demo run", ai: "AI-generated", sql: "Your SQL" } as const;

export function AskPage() {
  const w = useWorkspace();
  const ai = useAISettings();
  const [mode, setMode] = useState<"ask" | "sql">("ask");
  const [question, setQuestion] = useState("");
  const [sqlText, setSqlText] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [chartType, setChartType] = useState<ChartSpec["type"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [follow, setFollow] = useState("");
  const [insight, setInsight] = useState<string[] | null>(null);
  const [aiInsight, setAiInsight] = useState("");
  const [editing, setEditing] = useState(false);
  const [editSql, setEditSql] = useState("");
  const [streamed, setStreamed] = useState(false);
  const [why, setWhy] = useState(false);
  const [past, setPast] = useState<Run[]>([]);
  const last = useRef<Run | null>(null);
  const token = useRef(0);
  const chartBox = useRef<HTMLDivElement>(null);
  const auto = useRef(false);
  const { schema, schemas, dataset } = w;

  const show = (r: Run) => { const p = last.current; if (p && p.question !== r.question) setPast((l) => [...l.filter((x) => x.question !== p.question && x.question !== r.question), p].slice(-6)); else setPast((l) => l.filter((x) => x.question !== r.question)); last.current = r; setRun(r); setChartType(null); setInsight(null); setAiInsight(""); setFollow(""); setEditing(false); setStreamed(false); setWhy(false); };
  const cancel = (e: { preventDefault(): void }) => { e.preventDefault(); token.current++; cancelQuery(); setBusy(false); w.toast("Cancelled. Nothing was changed.", "info"); };

  const ask = useCallback(async (qText: string, prior?: { question: string; sql: string }) => {
    const text = qText.trim();
    if (!text) return;
    if (ai.mode === "byok" && !ai.config) { setErr("Enter your API key in Settings to ask with your own key, or switch back to demo mode."); return; }
    setErr(""); setBusy(true); if (!prior) setQuestion(text);
    const mine = ++token.current;
    const t0 = performance.now();
    try {
      const fresh = !w.schemas.length;
      const loaded = w.schemas.length ? w.schemas : await w.ensureData();
      const sc = w.schema ?? loaded[0];
      if (!sc) throw new Error("The sample data could not be loaded. Reload the page and try again.");
      if (ai.config) {
        const a = await generateSQL(ai.config, text, loaded.length > 1 ? loaded : sc, async (sql) => { await runSQL(sql); }, undefined, prior);
        const result = await runSQL(a.sql);
        if (mine !== token.current) return;
        const ms = Math.round(performance.now() - t0);
        show({ question: text, ...a, result, source: "ai", ms, table: sc.table }); w.log("question", text, { source: "ai", table: sc.table, ms });
      } else {
        const ds = datasetByTable(sc.table);
        const isBuiltin = fresh || w.builtin.includes(sc.table);
        const rec = ds && isBuiltin ? findRecordedIn(ds, text) : undefined;
        if (!rec) throw new Error(ds && isBuiltin ? "Demo mode only answers the recorded questions. Pick one below, or add your own key in Settings to ask anything." : "Demo mode only works on the bundled datasets. Add your own API key in Settings to ask questions about uploaded data.");
        const result = await runSQL(rec.sql);
        if (mine !== token.current) return;
        const ms = Math.round(performance.now() - t0);
        show({ question: text, sql: rec.sql, explanation: rec.explanation, result, source: "recorded", recordedId: rec.id, ms, table: sc.table }); w.log("question", text, { source: "recorded", table: sc.table, ms });
      }
      w.remember(text, "question", sc.table);
    } catch (e) { if (mine === token.current) { setErr((e as Error).message); setRun(null); } }
    finally { if (mine === token.current) setBusy(false); }
  }, [ai.config, ai.mode, w]);

  const runSql = useCallback(async (sql: string, label = "SQL editor query") => {
    const s = sql.trim();
    if (!s) return;
    setErr(""); setBusy(true);
    const mine = ++token.current; const t0 = performance.now();
    try {
      if (!w.schemas.length) await w.ensureData();
      const result = await runSQL(s);
      if (mine !== token.current) return;
      const ms = Math.round(performance.now() - t0);
      show({ question: label, sql: s, explanation: "Your own SQL, run through the same read-only guard as AI-written queries.", result, source: "sql", ms, table: w.schema?.table ?? "" });
      w.remember(s, "sql", w.schema?.table ?? ""); w.log("sql", s.slice(0, 80), { source: "sql", ms, table: w.schema?.table });
    } catch (e) { if (mine === token.current) { setErr((e as Error).message); } }
    finally { if (mine === token.current) setBusy(false); }
  }, [w]);

  // Deep links: /app/ask/?q=… (from the palette, history, library) run once.
  useEffect(() => {
    if (auto.current || !w.ready) return; auto.current = true;
    const q = new URLSearchParams(window.location.search).get("q");
    const sql = new URLSearchParams(window.location.search).get("sql");
    if (q) void ask(q); else if (sql) { setMode("sql"); setSqlText(sql); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.ready]);

  // The sidebar's question index asks here without reloading the page.
  useEffect(() => {
    const on = (e: Event) => { setMode("ask"); void ask((e as CustomEvent<string>).detail); };
    window.addEventListener("ib:ask", on); return () => window.removeEventListener("ib:ask", on);
  });

  const spec = useMemo(() => (run ? suggestChart(run.result.columns, run.result.rows) : null), [run]);
  const shownSpec: ChartSpec | null = spec ? { ...spec, type: chartType ?? spec.type } : null;
  const conf = useMemo(() => (run ? (() => { const src = extractSources(run.sql, schemas); return { src, c: scoreConfidence({ source: run.source, rowCount: run.result.rows.length, sql: run.sql, unknownIdentifiers: src.unknown, hasExplanation: !!run.explanation.trim() }) }; })() : null), [run, schemas]);
  const followUps = dataset && run?.recordedId ? dataset.followUps.filter((f) => f.after === run.recordedId) : [];
  const fmt = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en").format(v) : v === null ? "" : String(v));
  const recorded = (dataset ?? DATASETS[0]).recorded;
  const showRecorded = mode === "ask" && (dataset || !schemas.length) && !ai.config;

  const download = () => {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([toCSV(run.result.columns, run.result.rows)], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "insightboard-result.csv"; a.click(); URL.revokeObjectURL(url);
    w.log("export", "Exported result as CSV", { detail: run.question.slice(0, 60) }); w.toast("CSV downloaded.");
  };
  const explain = async (withAI: boolean) => {
    if (!run) return;
    setInsight(explainResult(run.result.columns, run.result.rows));
    if (withAI && ai.config) { setAiInsight("Asking your AI provider…"); try { setAiInsight(await explainWithAI(ai.config, run.question, run.result.columns, run.result.rows)); } catch (e) { setAiInsight(`AI explanation failed: ${(e as Error).message}`); } }
  };
  const pin = () => { if (!run || !shownSpec) return; w.pin(dataset?.id ?? `custom:${schema?.table}`, { title: run.question === "SQL editor query" ? `SQL: ${run.sql.slice(0, 60)}` : run.question, sql: run.sql, type: shownSpec.type }); w.toast("Pinned to Dashboards."); setNote("Pinned to Dashboards."); };

  const head = run ? headline(run.result.columns, run.result.rows, !!dataset) : null;
  const questionList = (
    <ol className="mt-1 divide-y divide-border border-y border-border">{recorded.map((r, i) => <li key={r.id}><button disabled={busy} onClick={() => void ask(r.question)} className="group flex min-h-11 w-full items-center gap-3 py-2 text-left text-[15px] font-medium hover:text-signal disabled:opacity-50"><span aria-hidden="true" className="kicker w-5">{String(i + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1">{r.question}</span><span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></button></li>)}</ol>
  );
  const composer = (
    <Card className="ruled !pl-14 sm:!pl-16">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl">{run ? "Ask the next one" : "Your question"}</h2>
            <div role="group" aria-label="Mode" className="flex overflow-hidden rounded-lg border border-border text-sm">
              <button className={`min-h-11 px-3 ${mode === "ask" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`} aria-pressed={mode === "ask"} onClick={() => setMode("ask")}>Ask in English</button>
              <button className={`min-h-11 border-l border-border px-3 ${mode === "sql" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`} aria-pressed={mode === "sql"} onClick={() => setMode("sql")}>SQL editor</button>
            </div>
          </div>
          {schemas.length > 1 && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Active table"><span className="text-muted-foreground">Table:</span>{schemas.map((s) => <Button key={s.table} variant={s.table === schema?.table ? "primary" : "outline"} className="!px-3 !py-1 text-xs" aria-pressed={s.table === schema?.table} onClick={() => { w.setActive(s.table); setRun(null); }}>{s.table}</Button>)}</div>}
          {mode === "ask" ? (
            <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void ask(question); }}>
              <label className="sr-only" htmlFor="q">Your question</label>
              <input id="q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. Which region earns the most revenue?" className={`${inputCls} flex-1`} />
              {busy ? <Button key="cancel" type="button" variant="outline" onClick={cancel}><Glyph name="stop" size={14} />Stop</Button> : <Button key="ask" type="submit" disabled={!question.trim()}>Ask</Button>}
            </form>
          ) : (
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void runSql(sqlText); }}>
              <label className="text-xs text-muted-foreground" htmlFor="sql">One read-only SELECT (or WITH … SELECT) on your loaded tables. Same guard as AI-written SQL: no file functions, no DDL/DML, 1,000 rows, 15 s. ⌘/Ctrl + Enter runs it.</label>
              <textarea id="sql" value={sqlText} onChange={(e) => setSqlText(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void runSql(sqlText); } }} rows={5} spellCheck={false} placeholder={SQL_PLACEHOLDER} className="w-full rounded-lg border border-border bg-background p-3 text-sm" />
              <div className="flex flex-wrap items-center gap-2">{busy ? <Button key="cancel" type="button" variant="outline" onClick={cancel}>Stop</Button> : <Button key="run" type="submit" disabled={!sqlText.trim()}>Run SQL</Button>}
                {schema && <Button type="button" variant="outline" onClick={() => setSqlText(`SELECT * FROM "${schema.table}" LIMIT 20`)}>Preview {schema.table}</Button>}</div>
            </form>
          )}
          {showRecorded && (run ? (
            <details className="mt-2"><summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">Other recorded questions</summary>{questionList}</details>
          ) : (
            <div className="mt-5"><p className="kicker">Demo mode: recorded questions on the {(dataset ?? DATASETS[0]).label.toLowerCase()} sample (no key needed)</p>{questionList}</div>
          ))}
          {err && <div className="mt-3" data-testid="error"><ErrorBox onRetry={mode === "ask" && question ? () => void ask(question) : undefined}>{err}</ErrorBox></div>}
          {w.error && !err && <div className="mt-3"><ErrorBox>{w.error}</ErrorBox></div>}
        </Card>
  );

  return (
    <>
      <PageHeader title="Ask" lede="Ask in plain English or write SQL. Every answer shows the exact query, what it read and how sure we are." actions={<Link href="/app/data/" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-foreground/25 bg-card px-4 text-sm font-medium hover:bg-muted"><Glyph name="data" />{schema ? `${schema.table} · ${schema.rowCount.toLocaleString("en")} rows` : "Choose data"}</Link>} />
      <div className="space-y-6">
        {!run && composer}

        {busy && !run && <Card aria-busy="true" role="status"><p className="text-sm text-muted-foreground">{w.status || "Running the query in your browser…"}</p><Skeleton className="mt-3 h-4 w-3/4" /><Skeleton className="mt-2 h-40 w-full" /></Card>}

        {past.length > 0 && (
          <ol aria-label="Earlier answers in this notebook" className="space-y-2">
            {past.map((p, i) => { const h = headline(p.result.columns, p.result.rows, !!dataset && p.table === schema?.table); return (
              <li key={p.question} className="grid grid-cols-[2.5rem_1fr] items-start gap-2 sm:grid-cols-[3rem_1fr]">
                <span aria-hidden="true" className="kicker pt-4">[{i + 1}]</span>
                <button onClick={() => show(p)} className="cell flex min-h-11 min-w-0 flex-col gap-0.5 px-4 py-3 text-left hover:border-foreground/50"><span className="text-xs text-muted-foreground">{p.question}</span><span className="text-sm font-semibold">{h.lead}{h.mark}{h.tail}</span></button>
              </li>); })}
          </ol>
        )}

        {run && conf && head && (
          <div className="grid items-start gap-2 sm:grid-cols-[3rem_1fr]">
          <span aria-hidden="true" className="hidden pt-6 font-mono text-sm font-medium text-signal sm:block">[{past.length + 1}]</span>
          <Card aria-live="polite" data-testid="result" className={busy ? "opacity-60" : ""}>
            <h2 className="text-sm font-medium tracking-normal text-muted-foreground [overflow-wrap:anywhere]">{run.question}</h2>
            <p className="mt-2 font-display text-[1.65rem] font-bold leading-[1.25] tracking-tight [overflow-wrap:anywhere] sm:text-[2.1rem]" data-testid="answer">{head.lead}<span key={run.question + head.mark} className="hl">{head.mark}</span>{head.tail}</p>
            <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_15rem]">
              <div className="min-w-0">
                {shownSpec && (
                  <div>
                    <div ref={chartBox}><ResultChart spec={shownSpec} rows={run.result.rows} xLabel={run.result.columns[shownSpec.x]} yLabel={run.result.columns[shownSpec.y]} /></div>
                    <div role="group" aria-label="Chart type" className="mt-2 flex flex-wrap items-center gap-1">
                      {chartChoices(spec).map((t) => <button key={t} className={`min-h-11 min-w-14 rounded-full px-3 text-xs font-medium ${shownSpec.type === t ? "bg-foreground text-background" : "hover:bg-muted"}`} aria-pressed={shownSpec.type === t} onClick={() => setChartType(t)}>{TYPE_LABEL[t]}</button>)}
                      <button className="ml-auto inline-flex min-h-11 items-center gap-1.5 px-2 text-xs underline-offset-2 hover:underline" onClick={() => void downloadChartPNG(chartBox.current, "insightboard-chart.png").then(() => w.toast("Chart PNG downloaded.")).catch((e) => w.toast((e as Error).message, "error"))}><Glyph name="download" size={14} />Download PNG</button>
                    </div>
                  </div>
                )}
                <details className="mt-2 border-t border-border" open={!shownSpec}>
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">The numbers <span className="font-normal text-muted-foreground">· {run.result.rows.length} row{run.result.rows.length === 1 ? "" : "s"} (max 1,000 shown)</span></summary>
                  <div tabIndex={0} role="region" aria-label="Result rows" className="max-h-80 overflow-auto">
                    <table className="w-full text-left text-sm"><caption className="sr-only">Query result</caption>
                      <thead className="sticky top-0 bg-card"><tr className="border-b-2 border-foreground">{run.result.columns.map((c, j) => <th key={c} scope="col" className={`px-2 py-2 font-semibold ${typeof run.result.rows[0]?.[j] === "number" ? "text-right" : ""}`}>{c.replace(/_/g, " ")}</th>)}</tr></thead>
                      <tbody>{run.result.rows.map((r, i) => <tr key={i} className="border-b border-border">{r.map((v, j) => <td key={j} className={`px-2 py-2 tabular-nums ${typeof v === "number" ? "text-right font-mono text-[13px]" : ""}`}>{fmt(v)}</td>)}</tr>)}</tbody></table>
                  </div>
                </details>
                <details className="border-y border-border"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Show the SQL</summary><pre className="mb-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap">{run.sql}</pre></details>
              </div>
              <aside aria-label="How this answer was made" className="min-w-0 space-y-4 text-xs xl:border-l xl:border-dashed xl:border-signal/50 xl:pl-4">
                <p className="min-h-5 text-sm leading-relaxed" data-testid="explanation"><Streamed text={run.explanation} onDone={() => setStreamed(true)} /></p>
                <div data-testid="confidence">
                  <p className="kicker">Confidence</p>
                  {conf.c ? (<>
                    <p className="mt-1 flex items-center gap-2 text-base font-bold"><span aria-hidden="true" className="flex gap-0.5">{[0, 1, 2].map((k) => <span key={k} className={`h-3.5 w-2 rounded-[1px] ${k < (conf.c!.level === "high" ? 3 : conf.c!.level === "medium" ? 2 : 1) ? "bg-signal" : "border border-border bg-muted"}`} />)}</span>{LEVEL[conf.c.level]}</p>
                    <button className="min-h-11 min-w-11 underline underline-offset-2" aria-expanded={why} onClick={() => setWhy(!why)}>{why ? "Hide reasons" : "Why?"}</button>
                    {why && <ul className="list-disc pl-4 text-muted-foreground">{conf.c.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
                  </>) : <p className="mt-1 text-muted-foreground">Not graded: this is SQL you wrote.</p>}
                </div>
                <div data-testid="sources">
                  <p className="kicker">Read from</p>
                  {conf.src.tables.length === 0 ? <p className="mt-1 text-muted-foreground">No loaded table matched this query.</p> : conf.src.tables.map((t) => (
                    <p key={t.table} className="mt-1 [overflow-wrap:anywhere]"><span className="font-mono font-medium">{t.table}</span> <span className="text-muted-foreground">· {t.rows.toLocaleString("en")} rows · {t.columns.join(", ") || "all columns"}</span></p>))}
                  <p className="mt-1.5 text-muted-foreground">Computed by DuckDB in this tab, not by a language model.</p>
                </div>
                <p className="kicker">{SOURCE_LABEL[run.source]} · {run.ms} ms</p>
              </aside>
            </div>
            {editing && (
              <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void runSql(editSql, run.question); }}>
                <label htmlFor="edit-sql" className="text-sm font-medium">Edit the SQL and re-run</label>
                <textarea id="edit-sql" data-testid="edit-sql" value={editSql} onChange={(e) => setEditSql(e.target.value)} rows={6} spellCheck={false} className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs" />
                <div className="flex gap-2"><Button type="submit" disabled={busy || !editSql.trim()}>Re-run</Button><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button></div>
              </form>)}
            {insight && (
              <div className="mt-3 rounded-lg border border-border p-3 text-sm" data-testid="insight"><p className="font-medium">What this result says</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">{insight.map((t, i) => <li key={i}>{t}</li>)}</ul>
                {aiInsight && <p className="mt-2 border-t border-border pt-2"><span className="font-medium">AI explanation: </span>{aiInsight}</p>}</div>)}
            <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm font-medium text-primary" data-testid="action-note">{note}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <Button onClick={pin} disabled={!shownSpec}><Glyph name="boards" size={16} />Pin</Button>
              <Button variant="outline" onClick={() => { setEditSql(run.sql); setEditing(true); }}><Glyph name="edit" size={16} />Edit SQL</Button>
              <Button variant="outline" disabled={busy || run.source === "sql"} onClick={() => void ask(run.question, run.source === "ai" ? { question: run.question, sql: run.sql } : undefined)}><Glyph name="refresh" size={16} />Retry</Button>
              <Button variant="outline" onClick={() => { if (schema) { w.saveQuestion(run.question, schema.table); setNote("Saved to Library."); } }} disabled={run.source === "sql"}><Glyph name="star" size={16} />Save</Button>
              <Button variant="outline" onClick={() => void explain(false)}>Explain result</Button>
              {ai.config && <Button variant="outline" onClick={() => void explain(true)}>Explain with AI</Button>}
              <Button variant="outline" onClick={download}><Glyph name="download" size={16} />CSV</Button>
            </div>
            {streamed && (ai.config || followUps.length > 0) && (
              <div className="mt-4 border-t border-border pt-3"><p className="text-sm font-medium">Follow up</p>
                {ai.config && run.source !== "sql" && (
                  <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void ask(follow, { question: run.question, sql: run.sql }); }}>
                    <label className="sr-only" htmlFor="follow">Refine this result</label>
                    <input id="follow" value={follow} onChange={(e) => setFollow(e.target.value)} placeholder="e.g. only for 2025, or break it down by category" className={`${inputCls} flex-1`} />
                    <Button type="submit" disabled={busy || !follow.trim()}>Refine</Button></form>)}
                {followUps.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{followUps.map((f) => <Button key={f.id} variant="outline" className="!px-3 !py-1.5 text-xs" disabled={busy} onClick={() => void ask(f.question)}>{f.question}</Button>)}</div>}
              </div>)}
          </Card>
          </div>
        )}
        {run && composer}
      </div>
    </>
  );
}
