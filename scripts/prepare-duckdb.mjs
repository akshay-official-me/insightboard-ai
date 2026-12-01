// Copies self-hosted DuckDB-WASM assets into public/duckdb. The wasm (33 MB) exceeds Cloudflare Pages'
// 25 MiB per-file limit, so it is split into 8 MB parts that the app reassembles in the browser.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
const dist = "node_modules/@duckdb/duckdb-wasm/dist";
const out = "public/duckdb";
mkdirSync(out, { recursive: true });
copyFileSync(`${dist}/duckdb-browser-eh.worker.js`, `${out}/duckdb-browser-eh.worker.js`);
const buf = readFileSync(`${dist}/duckdb-eh.wasm`);
const size = 8 * 1024 * 1024;
const parts = [];
for (let i = 0, n = 0; i < buf.length; i += size, n++) {
  const name = `duckdb-eh.wasm.part${n}`;
  const chunk = buf.subarray(i, i + size);
  writeFileSync(`${out}/${name}`, chunk);
  parts.push({ name, sha256: createHash("sha256").update(chunk).digest("hex"), bytes: chunk.length });
}
writeFileSync(`${out}/manifest.json`, JSON.stringify({ parts, bytes: buf.length }));
console.log(`duckdb assets ready: ${parts.length} wasm parts`);
