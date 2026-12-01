import { describe, it, expect } from "vitest";
import { parseCSV, safeCell, toCSV, tableNameFromFile } from "@/lib/csv";

describe("csv", () => {
  it("parses quotes, commas, CRLF and BOM", () => {
    expect(parseCSV('﻿a,b\r\n"x, y","he said ""hi"""\r\n')).toEqual([["a", "b"], ["x, y", 'he said "hi"']]);
  });
  it("neutralises formula injection", () => {
    for (const s of ["=1+1", "+cmd", "-2+3", "@SUM(A1)", "\tx"]) expect(safeCell(s).replace(/^"/, "")).toMatch(/^'/);
  });
  it("keeps real numbers numeric and escapes quotes", () => {
    expect(safeCell(-5)).toBe("-5");
    expect(safeCell('a"b')).toBe('"a""b"');
    expect(toCSV(["n", "v"], [["=x", 1]])).toBe("n,v\n'=x,1\n");
  });
  it("derives safe table names", () => {
    expect(tableNameFromFile("My Sales 2025.csv")).toBe("my_sales_2025");
    expect(tableNameFromFile("2025.csv")).toBe("t_2025");
  });
});
