import { describe, it, expect } from "vitest";
import { guardSQL, withRowLimit } from "@/lib/sql-guard";

describe("guardSQL", () => {
  it("allows SELECT and WITH", () => {
    expect(guardSQL("SELECT a FROM t;").ok).toBe(true);
    expect(guardSQL("with x as (select 1) select * from x").ok).toBe(true);
  });
  it.each([
    "DROP TABLE t", "DELETE FROM t", "SELECT 1; DROP TABLE t", "INSERT INTO t VALUES (1)", "COPY t TO 'x.csv'",
    "ATTACH 'x.db'", "SELECT * FROM read_csv('x.csv')", "SELECT * FROM 'x.csv'", "PRAGMA version", "select 1 /* unterminated",
    "", "CREATE TABLE a AS SELECT 1",
  ])("blocks %s", (s) => expect(guardSQL(s).ok).toBe(false));
  it("is not fooled by keywords inside strings or comments", () => {
    expect(guardSQL("SELECT 'drop; table' AS x -- delete\nFROM t").ok).toBe(true);
  });
  it("does not allow smuggling via comments", () => {
    expect(guardSQL("SELECT 1 /* ; */ ; DROP TABLE t").ok).toBe(false);
  });
  it("wraps with a row limit", () => expect(withRowLimit("SELECT 1", 5)).toBe("SELECT * FROM (SELECT 1) AS _q LIMIT 5"));
});
