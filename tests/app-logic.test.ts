import { describe, it, expect, vi } from "vitest";
import { suggestChart, chartPoints, chartChoices, axisLabel, isMoney } from "@/lib/chart";
import { addSaved, loadSaved, persistSaved, removeSaved } from "@/lib/saved";
import { RECORDED, findRecorded } from "@/lib/demo";
import { guardSQL } from "@/lib/sql-guard";
import { parseAnswer, buildSystemPrompt, generateSQL, type Schema } from "@/lib/nlsql";

const schema: Schema = { table: "sales", columns: [{ name: "region", type: "VARCHAR" }], sample: [["North"]], rowCount: 10 };

describe("chart", () => {
  it("bar for categories, line for dates, none otherwise", () => {
    expect(suggestChart(["r", "v"], [["a", 1], ["b", 2]])?.type).toBe("bar");
    expect(suggestChart(["d", "v"], [["2025-01", 1], ["2025-02", 2]])?.type).toBe("line");
    expect(suggestChart(["v"], [[1], [2]])).toBeNull();
    expect(suggestChart(["a", "b"], [["x", "y"], ["z", "w"]])).toBeNull();
    expect(chartPoints({ type: "bar", x: 0, y: 1 }, [["a", "3"]])).toEqual([{ label: "a", value: 3 }]);
  });
});
describe("saved questions", () => {
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  it("adds, dedupes, persists, removes", () => {
    const s = store();
    let l = addSaved([], " Top regions? ", "sales");
    l = addSaved(l, "Top regions?", "sales");
    expect(l).toHaveLength(1);
    persistSaved(s, l);
    expect(loadSaved(s)).toEqual(l);
    expect(removeSaved(l, l[0].id)).toEqual([]);
  });
  it("survives corrupt storage", () => expect(loadSaved({ getItem: () => "{oops", setItem: () => {} })).toEqual([]));
});
describe("demo", () => {
  it("every recorded SQL passes the guard and matches by normalised text", () => {
    for (const r of RECORDED) { expect(guardSQL(r.sql).ok).toBe(true); expect(findRecorded(r.question.toUpperCase())?.id).toBe(r.id); }
    expect(findRecorded("something else")).toBeUndefined();
  });
});
describe("nlsql", () => {
  it("parses fenced replies and rejects unsafe SQL", () => {
    expect(parseAnswer('```json\n{"sql":"SELECT 1;","explanation":"one"}\n```')).toEqual({ sql: "SELECT 1", explanation: "one" });
    expect(() => parseAnswer('{"sql":"DROP TABLE sales"}')).toThrow();
    expect(() => parseAnswer("{}")).toThrow();
  });
  it("prompt includes schema", () => expect(buildSystemPrompt(schema)).toContain('"region" VARCHAR'));
  it("retries once with the error fed back", async () => {
    const replies = ['{"sql":"DROP TABLE x"}', '{"sql":"SELECT 1","explanation":"ok"}'];
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: replies.shift() } }] })));
    vi.stubGlobal("fetch", fetchMock);
    const a = await generateSQL({ provider: "openai", apiKey: "k" }, "q", schema, async () => {});
    expect(a.sql).toBe("SELECT 1");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});

import { plain } from "@/lib/duck";
describe("duck value conversion", () => {
  it("converts bigint, decimals and dates", () => {
    expect(plain(5n)).toBe(5);
    expect(plain({ toString: () => "413855.50" })).toBe(413855.5);
    expect(plain(Date.UTC(2025, 0, 5), "Date<MILLISECOND>")).toBe("2025-01-05");
    expect(plain("x")).toBe("x");
  });
});

describe("prompt hardening", () => {
  it("caps long cells in the sample rows", () => {
    const p = buildSystemPrompt({ ...schema, sample: [["x".repeat(500)]] });
    expect(p).not.toContain("x".repeat(101));
  });
});

describe("chart honesty", () => {
  const best = [["2025-12", 9], ["2025-10", 7], ["2025-08", 5]];
  it("draws a ranking of months as bars only, never as a line running back in time", () => {
    const spec = suggestChart(["month", "revenue"], best);
    expect(spec?.type).toBe("bar");
    expect(chartChoices(spec, true)).toEqual(["bar"]);
  });
  it("labels months without a day-like year and marks money columns", () => {
    expect(axisLabel("2025-01")).toBe("Jan");
    expect(axisLabel("2025-01-06")).toBe("Jan 6");
    expect(isMoney("revenue")).toBe(true);
    expect(isMoney("units_sold")).toBe(false);
    expect(isMoney("churn_pct")).toBe(false);
  });
});
