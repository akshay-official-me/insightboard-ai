// Query history (localStorage): the questions / SQL you ran, never results or data.
export type HistoryItem = { id: string; text: string; kind: "question" | "sql"; table: string; at: number };
export const HISTORY_KEY = "insightboard.history.v1";
type Store = Pick<Storage, "getItem" | "setItem">;
export function loadHistory(store: Store): HistoryItem[] {
  try { const v = JSON.parse(store.getItem(HISTORY_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.text === "string" && (x.kind === "question" || x.kind === "sql")).map((x) => ({ id: String(x.id), text: x.text, kind: x.kind, table: String(x.table ?? ""), at: Number(x.at) || 0 })) : []; } catch { return []; }
}
export function addHistory(list: HistoryItem[], text: string, kind: HistoryItem["kind"], table: string, now = Date.now()): HistoryItem[] {
  const t = text.trim();
  if (!t) return list;
  const rest = list.filter((h) => !(h.text === t && h.kind === kind && h.table === table));
  return [{ id: `${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`, text: t, kind, table, at: now }, ...rest].slice(0, 100);
}
export function persistHistory(store: Store, list: HistoryItem[]) { try { store.setItem(HISTORY_KEY, JSON.stringify(list)); } catch { /* quota / private mode */ } }
