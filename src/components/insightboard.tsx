"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { EmptyArt, IconClose, IconUpload } from "@/components/kit/icons";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { ResultChart, downloadChartPNG } from "@/components/result-chart";
import { Dashboard, PinnedBoard } from "@/components/mini-dashboard";
import { ChangeCards } from "@/components/change-cards";
import { ProfilePanel } from "@/components/profile-panel";
import { useAISettings } from "@/lib/ai-settings";
import { tableNameFromFile, toCSV } from "@/lib/csv";
import { chartChoices, suggestChart, type ChartSpec } from "@/lib/chart";
import { DATASETS, datasetByTable, findRecordedIn, type Dataset } from "@/lib/datasets";
import { buildAutoDashboard } from "@/lib/autodash";
import { cancelQuery, dropTable, loadCSV, runSQL, type QueryResult } from "@/lib/duck";
import { explainResult } from "@/lib/insights";
import { explainWithAI, generateSQL, type Schema } from "@/lib/nlsql";
import { addHistory, loadHistory, persistHistory, type HistoryItem } from "@/lib/history";
import { addPin, decodeBoard, encodeBoard, loadBoard, persistBoard, removePin, type Board } from "@/lib/board";
import { addSaved, loadSaved, persistSaved, removeSaved, type SavedQuestion } from "@/lib/saved";

type Run = { question: string; sql: string; explanation: string; result: QueryResult; source: "recorded" | "ai" | "sql"; recordedId?: string };
const MAX_CSV_BYTES = 50 * 1024 * 1024;
const SQL_PLACEHOLDER = "SELECT region, ROUND(SUM(units * unit_price), 2) AS revenue\nFROM sales\nGROUP BY region\nORDER BY revenue DESC";
/** Very long names (a 5,000-character CSV header) are clipped for display; the full name stays in the tooltip. */
const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);
const TYPE_LABEL: Record<ChartSpec["type"], string> = { bar: "Bar", line: "Line", area: "Area" };

export function InsightBoard() {
  const ai = useAISettings();
  const [schemas, setSchemas] = useState<Schema[]>([]);
  const [active, setActive] = useState("");
  const [builtin, setBuiltin] = useState<string[]>([]); // table names that came from the gallery
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<"ask" | "sql">("ask");
  const [sqlText, setSqlText] = useState("");
  const [run, setRun] = useState<Run | null>(null);
  const [chartType, setChartType] = useState<ChartSpec["type"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<SavedQuestion[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [board, setBoard] = useState<Board>({ dataset: "", pins: [] });
  const [version, setVersion] = useState("0");
  const [follow, setFollow] = useState("");
  const [insight, setInsight] = useState<string[] | null>(null);
  const [aiInsight, setAiInsight] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [notice, setNotice] = useState("");
  const [profOpen, setProfOpen] = useState(false);
  const started = useRef(false);
  const [printDate, setPrintDate] = useState("");
  const chartBox = useRef<HTMLDivElement>(null);
  const loading = useRef<Promise<Schema | null> | null>(null);
  const pendingBoard = useRef<Board | null>(null);
  const token = useRef(0); // bumped by Cancel so a stopped question never shows a late answer

  const schema = schemas.find((s) => s.table === active) ?? schemas[0] ?? null;
  const dataset: Dataset | undefined = schema && builtin.includes(schema.table) ? datasetByTable(schema.table) : undefined;

  const updateSaved = (next: SavedQuestion[]) => { setSaved(next); persistSaved(localStorage, next); };
  const updateBoard = (next: Board) => { setBoard(next); persistBoard(localStorage, next); setShareUrl(""); };
  const remember = (text: string, kind: HistoryItem["kind"], table: string) => setHistory((h) => { const n = addHistory(h, text, kind, table); persistHistory(localStorage, n); return n; });

  const ingest = useCallback(async (table: string, text: string, fromGallery: boolean) => {
    setError(""); setStatus(`Loading ${table} into DuckDB (in your browser)…`);
    try {
      const sc = await loadCSV(table, text);
      setSchemas((l) => [...l.filter((s) => s.table !== sc.table), sc]);
      setBuiltin((b) => (fromGallery ? [...b.filter((x) => x !== sc.table), sc.table] : b.filter((x) => x !== sc.table)));
      setActive(sc.table); setVersion((v) => `${Number(v.split(":")[0]) + 1}:${sc.table}`); setStatus(""); setRun(null); setInsight(null);
      return sc;
    } catch (e) { setStatus(""); setError(`Could not read that CSV: ${(e as Error).message}`); return null; }
  }, []);

  const loadDataset = useCallback(async (ds: Dataset) => {
    setError(""); setStatus(`Loading ${ds.label}…`);
    try { return await ingest(ds.table, await (await fetch(ds.url)).text(), true); }
    catch (e) { setStatus(""); setError(String(e)); return null; }
  }, [ingest]);

  // The 33 MB DuckDB engine is only fetched on the first interaction (or when a question is asked), so the page itself stays light.
  const loadSample = useCallback(() => {
    loading.current ??= (async () => {
      const b = pendingBoard.current; pendingBoard.current = null;
      const ds = (b && DATASETS.find((d) => d.id === b.dataset)) || DATASETS[0];
      const sc = await loadDataset(ds);
      if (b && sc) { updateBoard(b); setNotice(`Opened a shared dashboard with ${b.pins.length} chart${b.pins.length === 1 ? "" : "s"}.`); }
      return sc;
    })().catch((e) => { setStatus(""); setError(String(e)); loading.current = null; return null; });
    return loading.current;
  }, [loadDataset]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setPrintDate(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
    setSaved(loadSaved(localStorage)); setHistory(loadHistory(localStorage)); setBoard(loadBoard(localStorage));
    const shared = decodeBoard(window.location.hash);
    if (shared && DATASETS.some((d) => d.id === shared.dataset) && shared.pins.length) { pendingBoard.current = shared; void loadSample(); return; }
    if ((window as unknown as { __ibEarly?: number }).__ibEarly) { void loadSample(); return; }
    const evs = ["pointerdown", "keydown", "touchstart", "wheel", "focusin"] as const;
    const go = () => { evs.forEach((e) => window.removeEventListener(e, go)); void loadSample(); };
    evs.forEach((e) => window.addEventListener(e, go, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, go));
  }, [loadSample]);

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      if (f.size > MAX_CSV_BYTES) { setError(`${f.name} is over 50 MB: please use a smaller CSV.`); continue; }
      let t = tableNameFromFile(f.name);
      for (let i = 2; builtin.includes(t); i++) t = `${tableNameFromFile(f.name)}_${i}`;
      await ingest(t, await f.text(), false);
    }
  };
  const removeTable = async (t: string) => {
    await dropTable(t);
    setSchemas((l) => { const n = l.filter((s) => s.table !== t); setActive((a) => (a === t ? n[0]?.table ?? "" : a)); return n; });
    setBuiltin((b) => b.filter((x) => x !== t)); setRun(null); setVersion((v) => `${Number(v.split(":")[0]) + 1}:`);
  };

  const show = (r: Run) => { setRun(r); setChartType(null); setInsight(null); setAiInsight(""); setFollow(""); };

  /* The Cancel and Run/Ask buttons have different keys on purpose: if React reused one DOM button, the click that cancels would turn it into a submit button and re-run the query. */
  const cancel = (e: { preventDefault(): void }) => { e.preventDefault(); token.current++; cancelQuery(); setBusy(false); setNotice("Cancelled. Nothing was changed; ask again any time."); };

  const ask = async (qText: string, prior?: { question: string; sql: string }) => {
    const text = qText.trim();
    if (!text) return;
    if (ai.mode === "byok" && !ai.config) { setError("Enter your API key above to ask with your own key, or switch back to demo mode."); return; }
    setError(""); setNotice(""); setBusy(true); setQuestion(prior ? "" : text);
    const mine = ++token.current;
    try {
      const fresh = !schemas.length;
      const loaded = schemas.length ? schemas : [await loadSample()].filter((x): x is Schema => !!x);
      const sc = schema ?? loaded[0];
      if (!sc) throw new Error("The sample data could not be loaded. Reload the page and try again.");
      if (ai.config) {
        const a = await generateSQL(ai.config, text, loaded.length > 1 ? loaded : sc, async (sql) => { await runSQL(sql); }, undefined, prior);
        const result = await runSQL(a.sql);
        if (mine !== token.current) return;
        show({ question: text, ...a, result, source: "ai" });
      } else {
        const ds = datasetByTable(sc.table);
        const isBuiltin = fresh || builtin.includes(sc.table);
        const rec = ds && isBuiltin ? findRecordedIn(ds, text) : undefined;
        if (!rec) throw new Error(ds && isBuiltin ? "Demo mode only answers the recorded questions. Pick one below, or switch to “Use my own key” to ask anything." : "Demo mode only works on the bundled datasets. Add your own API key to ask questions about your CSV, or use the SQL editor.");
        const result = await runSQL(rec.sql);
        if (mine !== token.current) return;
        show({ question: text, sql: rec.sql, explanation: rec.explanation, result, source: "recorded", recordedId: rec.id });
      }
      remember(text, "question", sc.table);
    } catch (e) { if (mine === token.current) { setError((e as Error).message); setRun(null); } }
    finally { if (mine === token.current) setBusy(false); }
  };

  const runEditor = async () => {
    const sql = sqlText.trim();
    if (!sql) return;
    setError(""); setNotice(""); setBusy(true);
    const mine = ++token.current;
    try {
      if (!schemas.length) await loadSample();
      const result = await runSQL(sql);
      if (mine !== token.current) return;
      show({ question: "SQL editor query", sql, explanation: "Your own SQL, run through the same read-only guard as AI-written queries.", result, source: "sql" });
      remember(sql, "sql", schema?.table ?? "");
    } catch (e) { if (mine === token.current) { setError((e as Error).message); setRun(null); } }
    finally { if (mine === token.current) setBusy(false); }
  };

  const spec = useMemo(() => (run ? suggestChart(run.result.columns, run.result.rows) : null), [run]);
  const shownSpec: ChartSpec | null = spec ? { ...spec, type: chartType ?? spec.type } : null;
  const auto = useMemo(() => (schema && !dataset ? buildAutoDashboard(schema) : null), [schema, dataset]);
  const dash = dataset ? { kpis: dataset.kpis, charts: dataset.charts, title: `${dataset.label} dashboard` } : auto ? { ...auto, title: `Auto dashboard: ${schema?.table}` } : null;
  const followUps = dataset && run?.recordedId ? dataset.followUps.filter((f) => f.after === run.recordedId) : [];

  const download = () => {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([toCSV(run.result.columns, run.result.rows)], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "insightboard-result.csv"; a.click(); URL.revokeObjectURL(url);
  };
  const explain = async (withAI: boolean) => {
    if (!run) return;
    setInsight(explainResult(run.result.columns, run.result.rows));
    if (withAI && ai.config) {
      setAiInsight("Asking your AI provider…");
      try { setAiInsight(await explainWithAI(ai.config, run.question, run.result.columns, run.result.rows)); } catch (e) { setAiInsight(`AI explanation failed: ${(e as Error).message}`); }
    }
  };
  const pin = () => {
    if (!run || !shownSpec) return;
    updateBoard(addPin(board, dataset?.id ?? `custom:${schema?.table}`, { title: run.question === "SQL editor query" ? `SQL: ${run.sql.slice(0, 60)}` : run.question, sql: run.sql, type: shownSpec.type }));
    setNotice("Pinned to My dashboard.");
  };
  const boardDs = DATASETS.find((d) => d.id === board.dataset);
  const boardReady = board.pins.length > 0 && (boardDs ? schemas.some((s) => s.table === boardDs.table) : board.dataset.startsWith("custom:") && schemas.some((s) => s.table === board.dataset.slice(7)));
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#b=${encodeBoard(board)}`;
    setShareUrl(url);
    try { await navigator.clipboard.writeText(url); setNotice("Share link copied."); } catch { setNotice("Copy the link below."); }
  };
  const fmt = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en").format(v) : v === null ? "" : String(v));
  const mySaved = saved.filter((s) => s.table === schema?.table);
  const myHistory = history.filter((h) => !schema || h.table === schema.table || h.table === "");
  const choices = chartChoices(spec);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px] print:block">
      <div className="min-w-0 space-y-6">
        <Card className="print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold"><span className="mr-2 font-mono text-sm font-medium text-signal">01</span>Your data</h2>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {status || (schema ? `${schema.table}: ${schema.rowCount.toLocaleString("en")} rows, ${schema.columns.length} columns${dataset ? ` (${dataset.label} sample)` : ""}` : "Sample data loads (in your browser) when you start using the page.")}
              </p>
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-foreground/25 bg-card px-4 py-2 text-sm font-medium hover:border-foreground/60 hover:bg-muted focus-within:ring-2 focus-within:ring-primary">
              <IconUpload />Upload CSV files
              <input type="file" multiple accept=".csv,text/csv" className="sr-only" aria-label="Upload CSV file" onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Files are read and queried entirely in this browser tab and never uploaded. Upload several CSVs and ask questions that join them. With your own key, only column names and 3 sample rows per table go to your chosen AI provider.</p>
          <div className="mt-3" role="group" aria-label="Sample datasets">
            <p className="text-xs font-medium text-muted-foreground">Sample datasets</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {DATASETS.map((d) => <Button key={d.id} variant={schema?.table === d.table && dataset?.id === d.id ? "primary" : "outline"} className="!px-3 !py-1.5 text-xs" aria-pressed={schema?.table === d.table && dataset?.id === d.id} title={d.description} disabled={!!status} onClick={() => void loadDataset(d)}>{d.label}</Button>)}
            </div>
          </div>
          {schemas.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Loaded tables">
              {schemas.map((s) => (
                <li key={s.table} className="flex items-center overflow-hidden rounded-lg border border-border text-xs">
                  <button className={`min-h-11 px-3 ${s.table === schema?.table ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`} aria-pressed={s.table === schema?.table} onClick={() => { setActive(s.table); setRun(null); }}>{s.table} · {s.rowCount.toLocaleString("en")} rows</button>
                  <button className="min-h-11 border-l border-border min-w-11 px-2.5 text-muted-foreground hover:text-foreground" aria-label={`Remove table ${s.table}`} onClick={() => void removeTable(s.table)}><IconClose className="mx-auto" width={14} height={14} /></button>
                </li>
              ))}
            </ul>
          )}
          {schemas.length > 1 && <p className="mt-2 text-xs text-muted-foreground" data-testid="join-hint">{schemas.length} tables loaded: write a JOIN in the SQL editor, or (with your own key) ask in plain English; the model sees every table’s columns.</p>}
          {schema && <p className="mt-3 flex flex-wrap gap-1.5">{schema.columns.map((c) => <Badge key={c.name} title={c.name} className="max-w-full break-all">{clip(c.name)} · {c.type.toLowerCase()}</Badge>)}</p>}
          {schema && <details className="mt-3" onToggle={(e) => setProfOpen(e.currentTarget.open)}><summary className="min-h-11 cursor-pointer py-1.5 text-sm font-medium">Data profile: types, missing values, outliers</summary><div className="mt-2">{profOpen && <ProfilePanel key={`${schema.table}:${schema.rowCount}:${version}`} schema={schema} />}</div></details>}
        </Card>

        {schema && <ChangeCards key={`cc:${version}`} schema={schema} measures={dataset?.measures} version={version} />}

        {dash && schema && <Dashboard key={`${schema.table}:${dataset?.id ?? "up"}`} title={dash.title} kpis={dash.kpis} charts={dash.charts} version={version} />}

        <Card className="print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold"><span className="mr-2 font-mono text-sm font-medium text-signal">02</span>Ask a question</h2>
            <div role="group" aria-label="Mode" className="flex overflow-hidden rounded-lg border border-border text-sm">
              <button className={`min-h-11 px-3 ${mode === "ask" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`} aria-pressed={mode === "ask"} onClick={() => setMode("ask")}>Ask in English</button>
              <button className={`min-h-11 border-l border-border px-3 ${mode === "sql" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`} aria-pressed={mode === "sql"} onClick={() => setMode("sql")}>SQL editor</button>
            </div>
          </div>
          {mode === "ask" ? (
            <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void ask(question); }}>
              <label className="sr-only" htmlFor="q">Your question</label>
              <input id="q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. Which region earns the most revenue?" className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
              {busy ? <Button key="cancel" type="button" variant="outline" onClick={cancel}>Cancel</Button> : <Button key="ask" type="submit" disabled={!question.trim()}>Ask</Button>}
            </form>
          ) : (
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void runEditor(); }}>
              <label className="text-xs text-muted-foreground" htmlFor="sql">One read-only SELECT (or WITH … SELECT) on your loaded tables. Same guard as AI-written SQL: no file functions, no DDL/DML, 1,000 rows, 15 s.</label>
              <textarea id="sql" value={sqlText} onChange={(e) => setSqlText(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void runEditor(); } }} rows={5} spellCheck={false} placeholder={SQL_PLACEHOLDER} className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs" />
              <div className="flex flex-wrap items-center gap-2">{busy ? <Button key="cancel" type="button" variant="outline" onClick={cancel}>Cancel</Button> : <Button key="run" type="submit" disabled={!sqlText.trim()}>Run SQL</Button>}{busy && <span className="text-xs text-muted-foreground" role="status">Running…</span>}<span className="text-xs text-muted-foreground">Ctrl/⌘ + Enter</span>
                {schema && <Button type="button" variant="outline" onClick={() => setSqlText(`SELECT * FROM "${schema.table}" LIMIT 20`)}>Preview {schema.table}</Button>}</div>
            </form>
          )}
          {mode === "ask" && (dataset || !schemas.length) && !ai.config && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">Demo mode: recorded questions on the {(dataset ?? DATASETS[0]).label.toLowerCase()} sample</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(dataset ?? DATASETS[0]).recorded.map((r) => <Button key={r.id} variant="outline" className="!px-3 !py-1.5 text-xs" disabled={busy} onClick={() => void ask(r.question)}>{r.question}</Button>)}
              </div>
            </div>
          )}
          {error && <p role="alert" data-testid="error" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>}
          {notice && <p role="status" className="mt-3 text-xs text-muted-foreground">{notice}</p>}
        </Card>

        {run && (
          <Card aria-live="polite" data-testid="result" className="print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{run.question}</h2>
              <Badge>{run.source === "recorded" ? "Recorded demo run" : run.source === "ai" ? "AI-generated" : "Your SQL"}</Badge>
            </div>
            <p className="mt-2 text-sm">{run.explanation}</p>
            {shownSpec && (
              <div className="mt-4">
                <div role="group" aria-label="Chart type" className="mb-2 flex flex-wrap gap-2">
                  {choices.map((t) => <Button key={t} variant={shownSpec.type === t ? "primary" : "outline"} className="!px-3 !py-1 text-xs" aria-pressed={shownSpec.type === t} onClick={() => setChartType(t)}>{TYPE_LABEL[t]}</Button>)}
                  <Button variant="outline" className="!px-3 !py-1 text-xs" onClick={() => void downloadChartPNG(chartBox.current, "insightboard-chart.png").catch((e) => setError((e as Error).message))}>Download PNG</Button>
                </div>
                <div ref={chartBox}><ResultChart spec={shownSpec} rows={run.result.rows} xLabel={run.result.columns[shownSpec.x]} yLabel={run.result.columns[shownSpec.y]} /></div>
              </div>
            )}
            <div tabIndex={0} role="region" aria-label="Result rows" className="mt-4 max-h-80 overflow-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Query result</caption>
                <thead className="sticky top-0 bg-muted"><tr>{run.result.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 font-medium">{c}</th>)}</tr></thead>
                <tbody>{run.result.rows.map((r, i) => <tr key={i} className="border-t border-border">{r.map((v, j) => <td key={j} className="px-3 py-1.5 tabular-nums">{fmt(v)}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{run.result.rows.length} row{run.result.rows.length === 1 ? "" : "s"} (max 1,000 shown)</p>
            <details className="mt-3"><summary className="min-h-11 cursor-pointer py-1.5 text-sm font-medium">Show the SQL</summary><pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap">{run.sql}</pre></details>
            {insight && (
              <div className="mt-3 rounded-lg border border-border p-3 text-sm" data-testid="insight">
                <p className="font-medium">What this result says</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">{insight.map((t, i) => <li key={i}>{t}</li>)}</ul>
                {aiInsight && <p className="mt-2 border-t border-border pt-2"><span className="font-medium">AI explanation: </span>{aiInsight}</p>}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => schema && updateSaved(addSaved(saved, run.question, schema.table))} disabled={run.source === "sql"}>Save question</Button>
              <Button variant="outline" onClick={() => void explain(false)}>Explain this result</Button>
              {ai.config && <Button variant="outline" onClick={() => void explain(true)}>Explain with AI</Button>}
              <Button variant="outline" onClick={pin} disabled={!shownSpec}>Pin to my dashboard</Button>
              <Button variant="outline" onClick={download}>Download CSV</Button>
            </div>
            {(ai.config || followUps.length > 0) && (
              <div className="mt-4 border-t border-border pt-3">
                <p className="text-sm font-medium">Follow up</p>
                {ai.config && run.source !== "sql" && (
                  <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void ask(follow, { question: run.question, sql: run.sql }); }}>
                    <label className="sr-only" htmlFor="follow">Refine this result</label>
                    <input id="follow" value={follow} onChange={(e) => setFollow(e.target.value)} placeholder="e.g. only for 2025, or break it down by category" className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
                    <Button type="submit" disabled={busy || !follow.trim()}>Refine</Button>
                  </form>
                )}
                {followUps.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{followUps.map((f) => <Button key={f.id} variant="outline" className="!px-3 !py-1.5 text-xs" disabled={busy} onClick={() => void ask(f.question)}>{f.question}</Button>)}</div>}
              </div>
            )}
          </Card>
        )}

        <Card data-testid="my-dashboard" className="print:border-0 print:p-0 print:shadow-none">
          <div className="hidden print:block" data-testid="print-header">
            <p className="text-2xl font-bold">InsightBoard report: {boardDs ? boardDs.label : board.dataset.replace("custom:", "")}</p>
            <p className="mt-1 text-xs">{board.pins.length} pinned chart{board.pins.length === 1 ? "" : "s"} · {printDate ? `${printDate} · ` : ""}Charts computed locally from the loaded data with DuckDB; no AI wrote any number.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold print:hidden">My dashboard</h2>
            <div className="flex flex-wrap gap-2 print:hidden">
              {boardReady && <Button variant="outline" onClick={() => window.print()}>Print report</Button>}
              {board.pins.length > 0 && boardDs && <Button variant="outline" onClick={() => void share()}>Copy share link</Button>}
            </div>
          </div>
          {board.pins.length === 0 ? <div className="mt-3 flex flex-col items-center gap-3 rounded-lg border border-dashed border-foreground/30 px-4 py-6 text-center sm:flex-row sm:text-left"><EmptyArt className="w-40 shrink-0" /><div><p className="font-display text-base font-semibold">Nothing pinned yet</p><p className="mt-1 text-sm text-muted-foreground">Ask a question, then choose “Pin to my dashboard”. Your board can be printed as a one-page report. Pins are stored in this browser (SQL only, never data).</p></div></div>
            : boardReady ? <div className="mt-3"><PinnedBoard pins={board.pins} version={version} onRemove={(id) => updateBoard(removePin(board, id))} /></div>
            : <p className="mt-2 text-sm text-muted-foreground">{board.pins.length} pinned chart{board.pins.length === 1 ? "" : "s"} for {boardDs ? boardDs.label : board.dataset.replace("custom:", "your table ")}. {boardDs ? <Button variant="outline" className="ml-1 !px-3 !py-1 text-xs" onClick={() => void loadDataset(boardDs)}>Load {boardDs.label}</Button> : "Upload that CSV again to view them."}</p>}
          {shareUrl && <div className="mt-3"><label className="text-xs text-muted-foreground" htmlFor="share">Anyone opening this link sees these charts on the same sample data. It holds only titles and SQL, no data.</label><input id="share" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-xs" /></div>}
        </Card>
      </div>

      <aside className="space-y-6 print:hidden">
        <AIModePanel />
        <Card>
          <h2 className="text-lg font-semibold">Saved questions</h2>
          {mySaved.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing saved yet. Questions (never data or keys) are stored in this browser only.</p> : (
            <ul className="mt-2 space-y-2">
              {mySaved.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-2 text-sm">
                  <button className="min-h-11 text-left underline-offset-2 hover:underline" onClick={() => void ask(s.question)}>{s.question}</button>
                  <button className="min-h-11 shrink-0 px-1 text-xs text-muted-foreground hover:text-foreground" aria-label={`Remove saved question: ${s.question}`} onClick={() => updateSaved(removeSaved(saved, s.id))}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">History</h2>
          {myHistory.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Your last 20 questions and SQL runs appear here.</p> : (
            <ul className="mt-2 space-y-1">
              {myHistory.slice(0, 8).map((h) => (
                <li key={h.id}><button className="min-h-11 w-full text-left text-sm underline-offset-2 hover:underline" onClick={() => { if (h.kind === "sql") { setMode("sql"); setSqlText(h.text); } else { setMode("ask"); setQuestion(h.text); } }}>
                  <span className="mr-1 text-xs text-muted-foreground">{h.kind === "sql" ? "SQL" : "Q"}</span><span className="break-words">{h.text.length > 70 ? `${h.text.slice(0, 70)}…` : h.text}</span></button></li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
