// Metric alert rules: a single-number SQL query compared with a threshold. Evaluated in the browser against loaded data.
export type AlertRule = { id: string; name: string; table: string; sql: string; op: "<" | ">"; threshold: number; fmt: "money" | "pct" | "int"; enabled: boolean; lastValue?: number; lastAt?: number; firing?: boolean };
export const breaches = (r: Pick<AlertRule, "op" | "threshold">, v: number) => (r.op === "<" ? v < r.threshold : v > r.threshold);
const M = "strftime(CAST(order_date AS DATE), '%Y-%m')";
export const SEED_ALERTS: AlertRule[] = [
  { id: "a1", name: "Monthly revenue falls below $60k", table: "sales", op: "<", threshold: 60000, fmt: "money", enabled: true, sql: `SELECT ROUND(SUM(units * unit_price), 0) FROM sales WHERE ${M} = (SELECT MAX(${M}) FROM sales)` },
  { id: "a2", name: "Monthly churn rises above 3%", table: "saas", op: ">", threshold: 3, fmt: "pct", enabled: true, sql: "SELECT ROUND(100.0 * SUM(churned_customers) / SUM(customers), 2) FROM saas WHERE month = (SELECT MAX(month) FROM saas)" },
  { id: "a3", name: "Marketing ROAS drops below 1.5x", table: "marketing", op: "<", threshold: 1.5, fmt: "int", enabled: false, sql: "SELECT ROUND(SUM(revenue) / SUM(spend), 2) FROM marketing" },
];
