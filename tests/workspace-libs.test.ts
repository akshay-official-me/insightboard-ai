import { describe, expect, it } from "vitest";
import { scoreConfidence } from "@/lib/confidence";
import { extractSources } from "@/lib/sources";
import { breaches, SEED_ALERTS } from "@/lib/alerts";
import type { Schema } from "@/lib/nlsql";

const schema: Schema = { table: "orders", columns: [{ name: "region", type: "VARCHAR" }, { name: "revenue", type: "DOUBLE" }, { name: "qty", type: "INTEGER" }] as Schema["columns"], sample: [], rowCount: 500 };

describe("scoreConfidence", () => {
  it("grades nothing for the user's own SQL", () => expect(scoreConfidence({ source: "sql", rowCount: 3, sql: "select 1" })).toBeNull());
  it("recorded queries are high", () => expect(scoreConfidence({ source: "recorded", rowCount: 4, sql: "select 1" })?.level).toBe("high"));
  it("AI answers with no rows are low", () => expect(scoreConfidence({ source: "ai", rowCount: 0, sql: "select * from orders" })?.level).toBe("low"));
  it("AI answers with unknown names or joins drop to medium", () => {
    expect(scoreConfidence({ source: "ai", rowCount: 5, sql: "select a from orders", unknownIdentifiers: 2 })?.level).toBe("medium");
    expect(scoreConfidence({ source: "ai", rowCount: 5, sql: "select * from a join b on 1=1 join c on 1=1" })?.level).toBe("medium");
  });
  it("a clean AI answer stays high and always explains why", () => { const c = scoreConfidence({ source: "ai", rowCount: 5, sql: "select region from orders", hasExplanation: true }); expect(c?.level).toBe("high"); expect(c?.reasons.length).toBeGreaterThan(0); });
});

describe("extractSources", () => {
  it("finds the table, the columns used and the rows scanned", () => {
    const s = extractSources('SELECT region, SUM(revenue) FROM orders GROUP BY region', [schema]);
    expect(s.tables).toHaveLength(1);
    expect(s.tables[0].table).toBe("orders");
    expect(s.tables[0].columns).toEqual(expect.arrayContaining(["region", "revenue"]));
    expect(s.tables[0].columns).not.toContain("qty");
    expect(s.rowsScanned).toBe(500);
  });
  it("ignores words inside string literals", () => expect(extractSources("SELECT region FROM orders WHERE region = 'qty'", [schema]).tables[0].columns).not.toContain("qty"));
  it("reports nothing for unknown tables", () => expect(extractSources("SELECT 1 FROM other", [schema]).tables).toEqual([]));
});

describe("alerts", () => {
  it("breaches respects direction", () => { expect(breaches({ op: "<", threshold: 10 }, 9)).toBe(true); expect(breaches({ op: "<", threshold: 10 }, 10)).toBe(false); expect(breaches({ op: ">", threshold: 10 }, 11)).toBe(true); });
  it("seed rules are well-formed and read-only", () => { expect(SEED_ALERTS.length).toBeGreaterThan(0); for (const a of SEED_ALERTS) expect(a.sql.trim().toLowerCase().startsWith("select")).toBe(true); });
});
