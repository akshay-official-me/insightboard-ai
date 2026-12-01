"use client";
// DuckDB-WASM, self-hosted from /duckdb (copied from node_modules by scripts/prepare-duckdb.mjs; no CDN).
import type { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import { guardSQL, withRowLimit } from "./sql-guard";

const QUERY_TIMEOUT_MS = 15_000;
const loadedTables = new Set<string>();
import type { Schema } from "./nlsql";

export type QueryResult = { columns: string[]; rows: unknown[][] };

let dbPromise: Promise<AsyncDuckDB> | null = null;
let currentWorker: Worker | null = null;
let locked = false; // true once enable_external_access=false is set on the current instance (it cannot be undone)
let wasmUrl: Promise<string> | null = null;
const csvStore = new Map<string, string>(); // kept in memory so the DB can be rebuilt after a timeout

async function sha256(buf: ArrayBuffer): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Fetch the self-hosted wasm parts, verify each SHA-256 and the total size against manifest.json, then reassemble. */
async function wasmBlobUrl(): Promise<string> {
  const m = (await (await fetch("/duckdb/manifest.json")).json()) as { parts: { name: string; sha256: string; bytes: number }[]; bytes: number };
  const bufs = await Promise.all(m.parts.map(async (p) => {
    const r = await fetch(`/duckdb/${p.name}`);
    if (!r.ok) throw new Error(`Failed to load ${p.name}`);
    const b = await r.arrayBuffer();
    if (b.byteLength !== p.bytes || (globalThis.crypto?.subtle && (await sha256(b)) !== p.sha256)) throw new Error(`Integrity check failed for ${p.name}`);
    return b;
  }));
  if (bufs.reduce((n, b) => n + b.byteLength, 0) !== m.bytes) throw new Error("DuckDB asset size mismatch");
  return URL.createObjectURL(new Blob(bufs, { type: "application/wasm" }));
}

export function getDB(): Promise<AsyncDuckDB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const duckdb = await import("@duckdb/duckdb-wasm");
      const worker = new Worker("/duckdb/duckdb-browser-eh.worker.js");
      currentWorker = worker;
      const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
      await db.instantiate(await (wasmUrl ??= wasmBlobUrl().catch((e) => { wasmUrl = null; throw e; })));
      for (const [table, text] of csvStore) await createTable(db, table, text);
      if (csvStore.size) await lockDown(db);
      return db;
    })();
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}

/** Defence in depth behind the SQL guard: once the CSVs are loaded, DuckDB may not touch any file at all. DuckDB cannot undo this, so loading a new CSV rebuilds the instance (see loadCSV). */
async function lockDown(db: AsyncDuckDB) {
  const conn = await db.connect();
  try { await conn.query("SET enable_external_access=false"); locked = true; }
  catch { /* keep working without the extra layer; the SQL guard still applies */ }
  finally { await conn.close(); }
}

/** A stuck query cannot be cancelled inside WASM: kill the worker; the next call re-instantiates and reloads the CSVs. */
function resetDB(why: Error = new Error(CANCELLED)) {
  currentWorker?.terminate();
  currentWorker = null;
  dbPromise = null;
  locked = false;
  [...running].forEach((stop) => stop(why)); // queries on the dead worker would never answer
}

/** Arrow -> plain JS: bigint/decimal -> number, date/timestamp (epoch ms) -> ISO date text. */
export function plain(v: unknown, type = ""): unknown {
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "number" && /Date|Timestamp/.test(type)) return new Date(v).toISOString().slice(0, type.includes("Timestamp") ? 19 : 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (v && typeof v === "object") { const s = String(v); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s; }
  return v;
}

/** Rejecters of the queries that are running right now; cancelQuery() stops them through the same path as the timeout. */
const running = new Set<(e: Error) => void>();
export const CANCELLED = "Query cancelled.";
export const TIMED_OUT = "Query took longer than 15 s and was stopped. Try a simpler question.";

/** Stop every running query: the worker is terminated (WASM cannot interrupt a query) and rebuilt on the next call. Returns how many were running. */
export function cancelQuery(): number {
  const n = running.size;
  if (n) resetDB(new Error(CANCELLED));
  return n;
}
export const isRunning = () => running.size > 0;

export async function runSQL(sql: string): Promise<QueryResult> {
  const g = guardSQL(sql, [...loadedTables]);
  if (!g.ok) throw new Error(g.reason);
  const conn = await (await getDB()).connect();
  let stopped = false, timer: ReturnType<typeof setTimeout> | undefined, stop!: (e: Error) => void;
  const interrupt = new Promise<never>((_, rej) => {
    stop = (e) => { stopped = true; rej(e); };
    running.add(stop);
    timer = setTimeout(() => resetDB(new Error(TIMED_OUT)), QUERY_TIMEOUT_MS);
  });
  try { return toResult(await Promise.race([conn.query(withRowLimit(g.sql)), interrupt])); }
  finally { clearTimeout(timer); running.delete(stop); if (!stopped) await conn.close(); }
}

async function createTable(db: AsyncDuckDB, table: string, text: string) {
  const file = `${table}.csv`;
  await db.registerFileText(file, text);
  const conn = await db.connect();
  try {
    await conn.query(`DROP TABLE IF EXISTS "${table}"`);
    await conn.query(`CREATE TABLE "${table}" AS SELECT * FROM read_csv_auto('${file}', header=true, sample_size=-1)`);
  } finally { await conn.close(); }
}

/** Load CSV text as a table (replaces an existing table of the same name) and describe it. */
export async function loadCSV(table: string, text: string): Promise<Schema> {
  csvStore.set(table, text);
  if (locked) resetDB(); // a locked instance cannot read a new CSV: rebuild with every table (the new one included), then lock again
  const db = await getDB();
  if (!locked) { await createTable(db, table, text); await lockDown(db); }
  loadedTables.add(table.toLowerCase());
  const d = await runInternal(`DESCRIBE "${table}"`);
  const columns = d.rows.map((r) => ({ name: String(r[0]), type: String(r[1]) }));
  const sample = (await runInternal(`SELECT * FROM "${table}" LIMIT 3`)).rows;
  const n = (await runInternal(`SELECT COUNT(*) FROM "${table}"`)).rows[0][0];
  return { table, columns, sample, rowCount: Number(n) };
}

/** Internal queries built by the app itself (profiling, auto-dashboard). Never pass user or model SQL here. */
export async function runInternal(sql: string): Promise<QueryResult> {
  const conn = await (await getDB()).connect();
  try {
    const t = await conn.query(sql);
    return toResult(t);
  } finally { await conn.close(); }
}

function toResult(t: { schema: { fields: { name: string; type: unknown }[] }; toArray(): unknown[] }): QueryResult {
  const fields = t.schema.fields;
  return { columns: fields.map((f) => f.name), rows: t.toArray().map((r) => fields.map((f) => plain((r as Record<string, unknown>)[f.name], String(f.type)))) };
}

/** Remove a loaded table (and its CSV text) so it can no longer be queried. */
export async function dropTable(table: string) {
  csvStore.delete(table);
  loadedTables.delete(table.toLowerCase());
  const conn = await (await getDB()).connect();
  try { await conn.query(`DROP TABLE IF EXISTS "${table}"`); } finally { await conn.close(); }
}
export const loadedTableNames = () => [...loadedTables];
