// Pinned dashboard: results you pin are kept as (title, SQL, chart type) and re-run live. Shareable as a link for the bundled datasets.
export type Pin = { id: string; title: string; sql: string; type: "bar" | "line" | "area" };
export type Board = { dataset: string; pins: Pin[] };
export const BOARD_KEY = "insightboard.board.v1";
type Store = Pick<Storage, "getItem" | "setItem">;
const okType = (t: unknown): t is Pin["type"] => t === "bar" || t === "line" || t === "area";

function clean(v: unknown): Pin[] {
  return Array.isArray(v) ? v.filter((p) => p && typeof p.title === "string" && typeof p.sql === "string" && okType(p.type)).slice(0, 12).map((p, i) => ({ id: String(p.id ?? i), title: p.title.slice(0, 200), sql: p.sql.slice(0, 4000), type: p.type })) : [];
}
export function loadBoard(store: Store): Board {
  try { const v = JSON.parse(store.getItem(BOARD_KEY) ?? "{}"); return { dataset: typeof v.dataset === "string" ? v.dataset : "", pins: clean(v.pins) }; } catch { return { dataset: "", pins: [] }; }
}
export function persistBoard(store: Store, b: Board) { try { store.setItem(BOARD_KEY, JSON.stringify(b)); } catch { /* quota */ } }
export function addPin(b: Board, dataset: string, p: Omit<Pin, "id">): Board {
  const base = b.dataset === dataset ? b.pins : [];
  if (base.some((x) => x.sql === p.sql)) return { dataset, pins: base };
  return { dataset, pins: [...base, { ...p, id: `${Date.now().toString(36)}${base.length}` }].slice(0, 12) };
}
export const removePin = (b: Board, id: string): Board => ({ ...b, pins: b.pins.filter((p) => p.id !== id) });

/** URL-safe base64 of the board (SQL is re-validated by the guard when the link is opened). */
export function encodeBoard(b: Board): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ d: b.dataset, p: b.pins.map((p) => [p.title, p.sql, p.type]) }));
  let s = ""; bytes.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeBoard(hash: string): Board | null {
  try {
    const b64 = hash.replace(/^#?b=/, "").replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (typeof j.d !== "string" || !Array.isArray(j.p)) return null;
    return { dataset: j.d, pins: clean(j.p.map((x: unknown[], i: number) => ({ id: i, title: x[0], sql: x[1], type: x[2] }))) };
  } catch { return null; }
}
