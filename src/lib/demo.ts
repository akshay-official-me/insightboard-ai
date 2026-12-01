// Demo mode: recorded text-to-SQL runs for the bundled sample CSV (public/sample-sales.csv).
// The SQL and explanation are recorded; the numbers are NOT: the SQL really runs in DuckDB-WASM on the sample data.
export const SAMPLE_TABLE = "sales";
export const SAMPLE_URL = "/sample-sales.csv";

export type Recorded = { id: string; question: string; sql: string; explanation: string };

export const RECORDED: Recorded[] = [
  {
    id: "rev-region",
    question: "Which region earns the most revenue?",
    sql: `SELECT region, ROUND(SUM(units * unit_price), 2) AS revenue FROM sales GROUP BY region ORDER BY revenue DESC`,
    explanation: "Revenue is units sold times unit price, summed per region and sorted from highest to lowest.",
  },
  {
    id: "monthly",
    question: "How does monthly revenue change over the year?",
    sql: `SELECT strftime(CAST(order_date AS DATE), '%Y-%m') AS month, ROUND(SUM(units * unit_price), 2) AS revenue FROM sales GROUP BY month ORDER BY month`,
    explanation: "Orders are grouped by calendar month and their revenue added up, so you can see the trend across 2025.",
  },
  {
    id: "top-products",
    question: "What are the top 5 products by units sold?",
    sql: `SELECT product, SUM(units) AS units_sold FROM sales GROUP BY product ORDER BY units_sold DESC LIMIT 5`,
    explanation: "Units are added up per product and the five biggest totals are kept.",
  },
  {
    id: "category-share",
    question: "How is revenue split by category?",
    sql: `SELECT category, ROUND(SUM(units * unit_price), 2) AS revenue, ROUND(100.0 * SUM(units * unit_price) / SUM(SUM(units * unit_price)) OVER (), 1) AS pct FROM sales GROUP BY category ORDER BY revenue DESC`,
    explanation: "Revenue per category, plus each category's percentage of total revenue.",
  },
  {
    id: "avg-order",
    question: "What is the average order size by region?",
    sql: `SELECT region, ROUND(AVG(units), 1) AS avg_units_per_order FROM sales GROUP BY region ORDER BY avg_units_per_order DESC`,
    explanation: "Each row is one order line; the average units per line is computed for every region.",
  },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export function findRecorded(question: string): Recorded | undefined {
  const n = norm(question);
  return RECORDED.find((r) => norm(r.question) === n);
}
