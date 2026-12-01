"use client";
// One client-side workspace shared by every page: session, persisted collections, activity log, notifications, toasts and the DuckDB engine state.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { tableNameFromFile } from "./csv";
import { DATASETS, datasetByTable, type Dataset } from "./datasets";
import { dropTable, loadCSV } from "./duck";
import type { Schema } from "./nlsql";
import { addHistory, loadHistory, persistHistory, type HistoryItem } from "./history";
import { loadSaved, persistSaved, addSaved, removeSaved, type SavedQuestion } from "./saved";
import { addPin, loadBoard, persistBoard, removePin, type Board, type Pin } from "./board";
import { SEED_ALERTS, type AlertRule } from "./alerts";
import { DEFAULT_PREFS, DEMO_USER, seedActivity, seedHistory, seedSaved, seedKeys, seedMembers, seedNotes, type Activity, type ActivityKind, type ApiKey, type Member, type Note, type Prefs } from "./seed";

export type Toast = { id: number; msg: string; kind: "ok" | "error" | "info"; undo?: () => void };
export type Session = { name: string; email: string; role: string; title: string };
const MAX_CSV_BYTES = 50 * 1024 * 1024;
const K = { session: "ib.session.v2", members: "ib.members.v1", activity: "ib.activity.v1", notes: "ib.notes.v1", keys: "ib.keys.v1", alerts: "ib.alerts.v1", prefs: "ib.prefs.v1", onboarded: "ib.onboarded.v1" };

function read<T>(key: string, fallback: () => T): T {
  try { const v = localStorage.getItem(key); if (v) return JSON.parse(v) as T; } catch { /* corrupt or private mode */ }
  const f = fallback(); write(key, f); return f;
}
function write(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* quota */ } }

type Ctx = {
  ready: boolean; session: Session | null; signIn: (s?: Partial<Session>) => void; signOut: () => void;
  members: Member[]; setMembers: (m: Member[]) => void; activity: Activity[]; log: (kind: ActivityKind, target: string, extra?: Partial<Activity>) => void;
  notes: Note[]; notify: (title: string, body: string, href?: string) => void; markNotes: (read: boolean, id?: string) => void;
  keys: ApiKey[]; setKeys: (k: ApiKey[]) => void; alerts: AlertRule[]; setAlerts: (a: AlertRule[]) => void; prefs: Prefs; setPrefs: (p: Prefs) => void;
  onboarded: boolean; setOnboarded: (b: boolean) => void;
  saved: SavedQuestion[]; setSaved: (s: SavedQuestion[]) => void; saveQuestion: (q: string, table: string) => void; unsave: (id: string) => void;
  history: HistoryItem[]; setHistory: (h: HistoryItem[]) => void; remember: (text: string, kind: HistoryItem["kind"], table: string) => void;
  board: Board; setBoard: (b: Board) => void; pin: (dataset: string, p: Omit<Pin, "id">) => void; unpin: (id: string) => void;
  toasts: Toast[]; toast: (msg: string, kind?: Toast["kind"], undo?: () => void) => void; dismiss: (id: number) => void;
  resetDemo: () => void;
  // engine
  schemas: Schema[]; active: string; setActive: (t: string) => void; schema: Schema | null; dataset: Dataset | undefined; builtin: string[];
  status: string; error: string; setError: (e: string) => void; version: string; engineStarted: boolean;
  ensureData: () => Promise<Schema[]>; loadDataset: (d: Dataset) => Promise<Schema | null>; addFiles: (f: FileList | File[] | null) => Promise<void>; removeTable: (t: string) => Promise<void>;
};
const C = createContext<Ctx | null>(null);
export const useWorkspace = () => { const v = useContext(C); if (!v) throw new Error("useWorkspace outside provider"); return v; };

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [members, setM] = useState<Member[]>([]);
  const [activity, setA] = useState<Activity[]>([]);
  const [notes, setN] = useState<Note[]>([]);
  const [keys, setK] = useState<ApiKey[]>([]);
  const [alerts, setAl] = useState<AlertRule[]>([]);
  const [prefs, setP] = useState<Prefs>(DEFAULT_PREFS);
  const [onboarded, setOb] = useState(true);
  const [saved, setS] = useState<SavedQuestion[]>([]);
  const [history, setH] = useState<HistoryItem[]>([]);
  const [board, setB] = useState<Board>({ dataset: "", pins: [] });
  const [toasts, setT] = useState<Toast[]>([]);
  const [schemas, setSchemas] = useState<Schema[]>([]);
  const [active, setActive] = useState("");
  const [builtin, setBuiltin] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState("0");
  const [engineStarted, setEngineStarted] = useState(false);
  const loading = useRef<Promise<Schema[]> | null>(null);
  const tid = useRef(1);
  const now0 = useRef(0);

  useEffect(() => {
    const now = Date.now(); now0.current = now;
    const s = read<Session | null>(K.session, () => null as unknown as Session);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(s && s.name ? s : null);
    setM(read(K.members, () => seedMembers(now))); setA(read(K.activity, () => seedActivity(now))); setN(read(K.notes, () => seedNotes(now)));
    setK(read(K.keys, () => seedKeys(now))); setAl(read(K.alerts, () => SEED_ALERTS)); setP(read(K.prefs, () => DEFAULT_PREFS));
    setOb(read(K.onboarded, () => false)); setS(localStorage.getItem("insightboard.saved.v1") === null ? (() => { const v = seedSaved(now); persistSaved(localStorage, v); return v; })() : loadSaved(localStorage));
    setH(localStorage.getItem("insightboard.history.v1") === null ? (() => { const v = seedHistory(now); persistHistory(localStorage, v); return v; })() : loadHistory(localStorage)); setB(localStorage.getItem("insightboard.board.v1") === null ? (() => { const v: Board = { dataset: "sales", pins: DATASETS[0].charts.map((c, i) => ({ id: `seed${i}`, title: c.title, sql: c.sql, type: c.type })) }; persistBoard(localStorage, v); return v; })() : loadBoard(localStorage));
    setReady(true);
  }, []);

  const upd = <T,>(set: (v: T) => void, key: string) => (v: T) => { set(v); write(key, v); };
  const setMembers = upd(setM, K.members), setKeys = upd(setK, K.keys), setAlerts = upd(setAl, K.alerts), setPrefs = upd(setP, K.prefs), setOnboarded = upd(setOb, K.onboarded);
  const setSaved = (v: SavedQuestion[]) => { setS(v); persistSaved(localStorage, v); };
  const setHistory = (v: HistoryItem[]) => { setH(v); persistHistory(localStorage, v); };
  const setBoard = (v: Board) => { setB(v); persistBoard(localStorage, v); };

  const toast = useCallback((msg: string, kind: Toast["kind"] = "ok", undo?: () => void) => {
    const id = tid.current++;
    setT((t) => [...t.slice(-3), { id, msg, kind, undo }]);
    setTimeout(() => setT((t) => t.filter((x) => x.id !== id)), undo ? 8000 : 4500);
  }, []);
  const dismiss = (id: number) => setT((t) => t.filter((x) => x.id !== id));

  const log = useCallback((kind: ActivityKind, target: string, extra: Partial<Activity> = {}) => {
    setA((a) => { const n = [{ id: `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, at: Date.now(), actor: session?.name ?? DEMO_USER.name, kind, target, ...extra }, ...a].slice(0, 600); write(K.activity, n); return n; });
  }, [session]);
  const notify = useCallback((title: string, body: string, href?: string) => {
    setN((n) => { const x = [{ id: `n${Date.now().toString(36)}`, at: Date.now(), title, body, href, read: false }, ...n].slice(0, 40); write(K.notes, x); return x; });
  }, []);
  const markNotes = (read_: boolean, id?: string) => setN((n) => { const x = n.map((m) => (!id || m.id === id ? { ...m, read: read_ } : m)); write(K.notes, x); return x; });

  const signIn = (s?: Partial<Session>) => { const v: Session = { ...DEMO_USER, ...s }; setSession(v); write(K.session, v); };
  const signOut = () => { setSession(null); try { localStorage.removeItem(K.session); } catch { /* ignore */ } };
  const resetDemo = () => {
    try { Object.values(K).forEach((k) => localStorage.removeItem(k)); ["insightboard.saved.v1", "insightboard.history.v1", "insightboard.board.v1"].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears in-memory engine state
    window.location.href = "/";
  };

  const saveQuestion = (q: string, table: string) => { const n = addSaved(saved, q, table); if (n === saved) { toast("Already in your library.", "info"); return; } setSaved(n); log("settings", `Saved question “${q.slice(0, 60)}”`); toast("Saved to Library."); };
  const unsave = (id: string) => setSaved(removeSaved(saved, id));
  const remember = (text: string, kind: HistoryItem["kind"], table: string) => setH((h) => { const n = addHistory(h, text, kind, table); persistHistory(localStorage, n); return n; });
  const pin = (dataset: string, p: Omit<Pin, "id">) => { setBoard(addPin(board, dataset, p)); log("pin", `Pinned “${p.title.slice(0, 60)}”`); };
  const unpin = (id: string) => setBoard(removePin(board, id));

  /* ---- engine ---- */
  const ingest = useCallback(async (table: string, text: string, fromGallery: boolean) => {
    setError(""); setStatus(`Loading ${table} into DuckDB (in your browser)…`);
    try {
      const sc = await loadCSV(table, text);
      setSchemas((l) => [...l.filter((s) => s.table !== sc.table), sc]);
      setBuiltin((b) => (fromGallery ? [...b.filter((x) => x !== sc.table), sc.table] : b.filter((x) => x !== sc.table)));
      setActive(sc.table); setVersion((v) => `${Number(v.split(":")[0]) + 1}:${sc.table}`); setStatus("");
      return sc;
    } catch (e) { setStatus(""); setError(`Could not read that CSV: ${(e as Error).message}`); return null; }
  }, []);
  const loadDataset = useCallback(async (ds: Dataset) => {
    setEngineStarted(true); setError(""); setStatus(`Loading ${ds.label}…`);
    try { const sc = await ingest(ds.table, await (await fetch(ds.url)).text(), true); return sc; }
    catch (e) { setStatus(""); setError(String(e)); return null; }
  }, [ingest]);
  /** Loads the default sample once; later calls reuse the loaded tables. */
  const ensureData = useCallback((): Promise<Schema[]> => {
    if (schemas.length) return Promise.resolve(schemas);
    loading.current ??= (async () => { const sc = await loadDataset(DATASETS[0]); return sc ? [sc] : []; })().finally(() => { loading.current = null; });
    return loading.current;
  }, [schemas, loadDataset]);
  const addFiles = useCallback(async (files: FileList | File[] | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      if (f.size > MAX_CSV_BYTES) { setError(`${f.name} is over 50 MB: please use a smaller CSV.`); toast(`${f.name} is over 50 MB`, "error"); continue; }
      let t = tableNameFromFile(f.name);
      for (let i = 2; DATASETS.some((d) => d.table === t) && builtin.includes(t); i++) t = `${tableNameFromFile(f.name)}_${i}`;
      setEngineStarted(true);
      const sc = await ingest(t, await f.text(), false);
      if (sc) { log("dataset", `Uploaded ${f.name}`, { detail: `${sc.rowCount.toLocaleString("en")} rows`, table: sc.table }); toast(`${f.name} loaded: ${sc.rowCount.toLocaleString("en")} rows.`); }
    }
  }, [builtin, ingest, log, toast]);
  const removeTable = useCallback(async (t: string) => {
    await dropTable(t);
    setSchemas((l) => { const n = l.filter((s) => s.table !== t); setActive((a) => (a === t ? n[0]?.table ?? "" : a)); return n; });
    setBuiltin((b) => b.filter((x) => x !== t)); setVersion((v) => `${Number(v.split(":")[0]) + 1}:`);
  }, []);

  const schema = schemas.find((s) => s.table === active) ?? schemas[0] ?? null;
  const dataset = schema && builtin.includes(schema.table) ? datasetByTable(schema.table) : undefined;

  const value = useMemo<Ctx>(() => ({
    ready, session, signIn, signOut, members, setMembers, activity, log, notes, notify, markNotes, keys, setKeys, alerts, setAlerts, prefs, setPrefs, onboarded, setOnboarded,
    saved, setSaved, saveQuestion, unsave, history, setHistory, remember, board, setBoard, pin, unpin, toasts, toast, dismiss, resetDemo,
    schemas, active, setActive, schema, dataset, builtin, status, error, setError, version, engineStarted, ensureData, loadDataset, addFiles, removeTable,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [ready, session, members, activity, notes, keys, alerts, prefs, onboarded, saved, history, board, toasts, schemas, active, builtin, status, error, version, engineStarted, log, notify, toast, ensureData, loadDataset, addFiles, removeTable]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
