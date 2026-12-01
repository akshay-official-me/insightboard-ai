// Saved questions live in localStorage (questions only: never keys or data).
export type SavedQuestion = { id: string; question: string; table: string; at?: number };
export const SAVED_KEY = "insightboard.saved.v1";
type Store = Pick<Storage, "getItem" | "setItem">;

export function loadSaved(store: Store): SavedQuestion[] {
  try {
    const v = JSON.parse(store.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.question === "string").map((x) => ({ id: x.id, question: x.question, table: String(x.table ?? ""), ...(Number(x.at) ? { at: Number(x.at) } : {}) })) : [];
  } catch { return []; }
}
export function addSaved(list: SavedQuestion[], question: string, table: string): SavedQuestion[] {
  const q = question.trim();
  if (!q || list.some((s) => s.question === q && s.table === table)) return list;
  return [{ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, question: q, table, at: Date.now() }, ...list].slice(0, 60);
}
export function removeSaved(list: SavedQuestion[], id: string): SavedQuestion[] { return list.filter((s) => s.id !== id); }
export function persistSaved(store: Store, list: SavedQuestion[]) { try { store.setItem(SAVED_KEY, JSON.stringify(list)); } catch { /* quota / private mode */ } }
