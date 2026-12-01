// Honest, rule-based confidence for an answer. It never claims the model is "right": it reports what can be checked.
export type Confidence = { level: "high" | "medium" | "low"; reasons: string[] };

export function scoreConfidence(i: { source: "recorded" | "ai" | "sql"; rowCount: number; sql: string; unknownIdentifiers?: number; hasExplanation?: boolean }): Confidence | null {
  if (i.source === "sql") return null; // your own SQL: nothing to grade
  if (i.source === "recorded") return { level: "high", reasons: ["Recorded query that was checked by hand", "Passed the SQL guard", `Numbers computed live by DuckDB (${i.rowCount} row${i.rowCount === 1 ? "" : "s"})`] };
  const reasons: string[] = ["Passed the SQL guard and ran without errors"];
  let level: Confidence["level"] = "high";
  const down = (to: Confidence["level"], why: string) => { reasons.push(why); if (to === "low" || level === "high") level = to === "low" ? "low" : level === "low" ? "low" : "medium"; };
  if (i.rowCount === 0) down("low", "The query returned no rows, so the filter may not match what you meant");
  if (i.rowCount >= 1000) down("medium", "Result was cut at 1,000 rows");
  if ((i.unknownIdentifiers ?? 0) > 0) down("medium", `${i.unknownIdentifiers} name${i.unknownIdentifiers === 1 ? "" : "s"} in the SQL did not match a column (aliases are fine; check the SQL)`);
  if ((i.sql.match(/\bselect\b/gi) ?? []).length > 2 || (i.sql.match(/\bjoin\b/gi) ?? []).length > 1) down("medium", "Complex query (nested or multi-join): worth reading the SQL");
  if (i.hasExplanation === false) down("medium", "The model gave no explanation of its reading of your question");
  return { level, reasons };
}
