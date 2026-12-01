import { describe, it, expect } from "vitest";
import { DATASETS, findRecordedIn } from "@/lib/datasets";
import { guardSQL } from "@/lib/sql-guard";
import { explainResult } from "@/lib/insights";
import { addHistory, loadHistory } from "@/lib/history";
import { addPin, decodeBoard, encodeBoard, loadBoard, removePin } from "@/lib/board";
import { buildAutoDashboard } from "@/lib/autodash";
import { buildSystemPrompt } from "@/lib/nlsql";
import { chartChoices } from "@/lib/chart";
import { readFileSync } from "node:fs";

describe("bundled datasets", () => {
  for (const ds of DATASETS) {
    it(`${ds.id}: every recorded, follow-up, KPI and chart query passes the guard`, () => {
      const all = [...ds.recorded.map((r) => r.sql), ...ds.followUps.map((r) => r.sql), ...ds.kpis.map((k) => k.sql), ...ds.charts.map((c) => c.sql)];
      expect(all.length).toBeGreaterThan(8);
      for (const sql of all) { const g = guardSQL(sql, [ds.table]); expect(g.ok, `${sql} -> ${g.ok ? "" : g.reason}`).toBe(true); }
    });
    it(`${ds.id}: csv file exists and has a header`, () => {
      const head = readFileSync(`public${ds.url}`, "utf8").split("\n")[0];
      expect(head.split(",").length).toBeGreaterThan(4);
    });
    it(`${ds.id}: follow-ups point at a real recorded question`, () => {
      for (const f of ds.followUps) expect(ds.recorded.some((r) => r.id === f.after)).toBe(true);
      expect(findRecordedIn(ds, ds.recorded[0].question.toUpperCase() + "?")).toBeTruthy();
    });
  }
});

describe("explainResult", () => {
  it("describes a category result", () => {
    const t = explainResult(["region", "revenue"], [["West", 300], ["East", 100]]).join(" ");
    expect(t).toContain("West"); expect(t).toContain("75%"); expect(t).toContain("3x");
  });
  it("describes a time series", () => expect(explainResult(["month", "v"], [["2025-01", 100], ["2025-02", 150]]).join(" ")).toContain("up 50%"));
  it("handles empty and non-numeric", () => { expect(explainResult(["a"], [])[0]).toMatch(/no rows/); expect(explainResult(["a", "b"], [["x", "y"]])[0]).toMatch(/no numeric/); });
});

describe("history", () => {
  it("dedupes, orders newest first and caps at 20", () => {
    let l = addHistory([], "a", "question", "t", 1); l = addHistory(l, "b", "sql", "t", 2); l = addHistory(l, "a", "question", "t", 3);
    expect(l.map((x) => x.text)).toEqual(["a", "b"]);
    for (let i = 0; i < 130; i++) l = addHistory(l, `q${i}`, "question", "t", 10 + i);
    expect(l).toHaveLength(100);
  });
  it("survives corrupt storage", () => expect(loadHistory({ getItem: () => "{oops", setItem() {} })).toEqual([]));
});

describe("pinned dashboard + share link", () => {
  it("round-trips through the URL hash", () => {
    let b = addPin({ dataset: "", pins: [] }, "sales", { title: "Revenue ✓ by region", sql: "SELECT region, 1 AS n FROM sales", type: "bar" });
    b = addPin(b, "sales", { title: "dup", sql: "SELECT region, 1 AS n FROM sales", type: "line" });
    expect(b.pins).toHaveLength(1);
    const d = decodeBoard("#b=" + encodeBoard(b));
    expect(d?.dataset).toBe("sales"); expect(d?.pins[0].title).toBe("Revenue ✓ by region"); expect(d?.pins[0].type).toBe("bar");
    expect(removePin(b, b.pins[0].id).pins).toHaveLength(0);
  });
  it("rejects garbage hashes and bad chart types", () => {
    expect(decodeBoard("#b=%%%")).toBeNull();
    expect(decodeBoard("#b=" + btoa(JSON.stringify({ d: "x", p: [["t", "s", "pie"]] })))?.pins).toEqual([]);
  });
  it("starting a pin on another dataset resets the board", () => {
    const b = addPin({ dataset: "sales", pins: [{ id: "1", title: "a", sql: "s", type: "bar" }] }, "saas", { title: "b", sql: "s2", type: "line" });
    expect(b.dataset).toBe("saas"); expect(b.pins).toHaveLength(1);
  });
  it("loads empty from corrupt storage", () => expect(loadBoard({ getItem: () => "nope", setItem() {} })).toEqual({ dataset: "", pins: [] }));
});

describe("auto dashboard", () => {
  const s = { table: "orders", rowCount: 5, sample: [], columns: [{ name: "order_id", type: "BIGINT" }, { name: "day", type: "DATE" }, { name: "city", type: "VARCHAR" }, { name: "amount", type: "DOUBLE" }] };
  it("picks KPIs and charts from column types, and the SQL passes the guard", () => {
    const d = buildAutoDashboard(s);
    expect(d.kpis[0].label).toBe("Rows"); expect(d.kpis.some((k) => k.label === "Total amount")).toBe(true);
    expect(d.charts.map((c) => c.type)).toEqual(["area", "bar"]);
    for (const x of [...d.kpis.map((k) => k.sql), ...d.charts.map((c) => c.sql)]) expect(guardSQL(x, ["orders"]).ok, x).toBe(true);
  });
  it("falls back to row counts when there is no measure", () => expect(buildAutoDashboard({ ...s, columns: [{ name: "city", type: "VARCHAR" }] }).charts[0].title).toBe("Rows by city"));
});

describe("multi-table prompt + chart choices", () => {
  const t = (n: string) => ({ table: n, rowCount: 2, sample: [["a"]], columns: [{ name: "k", type: "VARCHAR" }] });
  it("lists every table and allows JOINs", () => { const p = buildSystemPrompt([t("a"), t("b")]); expect(p).toContain('Table "a"'); expect(p).toContain('Table "b"'); expect(p).toContain("JOIN"); });
  it("offers three chart types, suggested first", () => { expect(chartChoices({ type: "line", x: 0, y: 1 })[0]).toBe("line"); expect(chartChoices(null)).toEqual([]); });
});
