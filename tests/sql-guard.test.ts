import { describe, it, expect } from "vitest";
import { guardSQL, withRowLimit, tokenize } from "@/lib/sql-guard";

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

describe("guardSQL allow-list (QA bypass cases)", () => {
  const bad = [
    `SELECT * FROM "read_csv"('x.csv')`, `SELECT * FROM "read_csv_auto"('http://evil/x.csv')`, `SELECT * FROM "glob"('*')`,
    `SELECT * FROM READ_CSV('x.csv')`, `SELECT * FROM duckdb_settings()`, `SELECT * FROM duckdb_extensions()`, `SELECT getenv('HOME')`,
    `SELECT current_setting('x')`, `SELECT * FROM pragma_database_list()`, `SELECT * FROM generate_series(1,1e11)`,
    `SELECT repeat('a',1e9)`, `SELECT lpad('a',1000000000,'b')`, `SELECT * FROM sales, generate_series(1,5)`, `SELECT * FROM range(1e10)`,
    `SELECT * FROM information_schema.tables`, `SELECT * FROM "information_schema"."tables"`, `SELECT * FROM main.sales`,
    `SELECT * FROM sqlite_master`, `SELECT * FROM other_table`, `SELECT * FROM "sales" JOIN secret ON 1=1`,
    `SELECT unnest([1,2])`, `SELECT * FROM sales WHERE x IN (SELECT * FROM read_text('f'))`, `SELECT list_transform([1], x -> x)`,
    `SELECT "load_extension"('x')`, `SELECT * FROM (SELECT 1) CROSS JOIN glob('*')`,
  ];
  it.each(bad)("rejects %s", (s) => expect(guardSQL(s, ["sales"]).ok).toBe(false));
  it("allows normal analytics", () => {
    for (const s of [
      `SELECT region, ROUND(SUM(units * unit_price), 2) AS revenue FROM sales GROUP BY region ORDER BY revenue DESC`,
      `SELECT strftime(CAST(order_date AS DATE), '%Y-%m') AS m, SUM(units) OVER (PARTITION BY region) FROM "sales"`,
      `WITH t AS (SELECT region, COUNT(*) c FROM sales GROUP BY 1) SELECT * FROM t WHERE c IN (1, 2)`,
      `SELECT "sum"(units), CAST(units AS DECIMAL(10,2)), replace(region, 'a', 'b') FROM sales s JOIN sales USING (region)`,
    ]) expect(guardSQL(s, ["sales"])).toEqual({ ok: true, sql: s });
  });
  it("tokenizer keeps quoted identifier names", () => expect(tokenize(`"glob"(1)`)[0]).toEqual({ t: "qid", v: "glob" }));
});
