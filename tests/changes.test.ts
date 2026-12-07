import { describe, it, expect } from "vitest";
import { computeChanges, describeChange, pickMeasures, timeColumn, type Query } from "@/lib/changes";
import type { Schema } from "@/lib/nlsql";

const schema: Schema = { table: "shop", rowCount: 10, sample: [], columns: [
  { name: "order_id", type: "BIGINT" }, { name: "day", type: "DATE" }, { name: "region", type: "VARCHAR" }, { name: "amount", type: "DOUBLE" }, { name: "unit_price", type: "DOUBLE" },
] };

describe("what changed", () => {
  it("finds the date column and skips ids and prices as measures", () => {
    expect(timeColumn(schema)).toBe("day");
    expect(pickMeasures(schema).map((m) => m.label)).toEqual(["amount"]);
  });
  it("describes a rise with percent, amount and driver, in plain templates", () => {
    const c = describeChange({ label: "revenue", expr: "x", fmt: "money" }, "2025-12-01", "2025-11-01", 1200, 1000, { dimension: "region", value: "West", share: 0.75 });
    expect(c.headline).toBe("Revenue rose 20% (+$200) in Dec 2025 vs Nov 2025");
    expect(c.detail).toBe("Biggest contributor: the West region, about 75% of the change.");
    expect(c.direction).toBe("up");
  });
  it("describes falls and flat months, and never divides by zero", () => {
    expect(describeChange({ label: "units", expr: "x" }, "2025-02-01", "2025-01-01", 5, 10).headline).toBe("Units fell 50% (-5) in Feb 2025 vs Jan 2025");
    expect(describeChange({ label: "units", expr: "x" }, "2025-02-01", "2025-01-01", 5, 5).direction).toBe("flat");
    expect(describeChange({ label: "units", expr: "x" }, "2025-02-01", "2025-01-01", 5, 0).headline).toBe("Units rose (+5) in Feb 2025 vs Jan 2025");
  });
  it("computes cards from query results and picks the segment that moved most", async () => {
    const query: Query = async (sql) => {
      if (sql.includes("COUNT(DISTINCT")) return { columns: ["n"], rows: [[3]] };
      if (sql.includes("CASE WHEN")) return { columns: ["region", "d"], rows: [["East", 10], ["West", 80], ["North", -5]] };
      return { columns: ["m", "s"], rows: [["2025-12-01", 200], ["2025-11-01", 100]] };
    };
    const cards = await computeChanges(schema, query);
    expect(cards).toHaveLength(1);
    expect(cards[0].driver).toMatchObject({ dimension: "region", value: "West" });
    expect(cards[0].driver!.share).toBeCloseTo(0.8);
    expect(cards[0].headline).toContain("rose 100%");
  });
  it("returns nothing without a date column or with a single month", async () => {
    expect(await computeChanges({ ...schema, columns: schema.columns.filter((c) => c.type !== "DATE") }, async () => ({ columns: [], rows: [] }))).toEqual([]);
    expect(await computeChanges(schema, async (sql) => (sql.includes("COUNT(DISTINCT") ? { columns: [], rows: [[1]] } : { columns: [], rows: [["2025-12-01", 5]] }))).toEqual([]);
  });
  it("only ever puts quoted identifiers and a validated date into SQL", async () => {
    const seen: string[] = [];
    const evil: Schema = { ...schema, table: 'a"b', columns: [{ name: 'd"ay', type: "DATE" }, { name: 'r"eg', type: "VARCHAR" }, { name: "amt", type: "DOUBLE" }] };
    await computeChanges(evil, async (sql) => { seen.push(sql); return sql.includes("COUNT(DISTINCT") ? { columns: [], rows: [[3]] } : { columns: [], rows: [["2025-12-01'; DROP TABLE x;--", 2], ["2025-11-01", 1]] }; });
    expect(seen.some((s) => s.includes('"a""b"'))).toBe(true);
    expect(seen.some((s) => s.includes("DROP TABLE x"))).toBe(false);
  });
});
