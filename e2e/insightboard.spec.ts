import { test, expect } from "@playwright/test";

test("demo question runs real SQL in DuckDB-WASM and shows chart + table; saved question persists", async ({ page }) => {
  await page.goto("/");
  // No warm-up: the engine loads lazily, so asking straight away must still work.
  await page.getByRole("button", { name: "Which region earns the most revenue?" }).click();
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  const result = page.getByTestId("result");
  await expect(result.getByRole("img", { name: /bar chart/i })).toBeVisible({ timeout: 30_000 });
  await expect(result.getByRole("row")).toHaveCount(5); // header + 4 regions
  await expect(result.getByText("Recorded demo run")).toBeVisible();
  await result.getByRole("button", { name: "Save question" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Which region earns the most revenue?" }).last()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Saved questions" })).toBeVisible();
});

test("BYOK path: guard rejects bypass SQL from the model; a safe query runs in real DuckDB", async ({ page }) => {
  let bad = true;
  await page.route("https://api.openai.com/**", (route) => {
    const sql = bad ? `SELECT * FROM "read_csv"('sales.csv')` : "SELECT region, COUNT(*) AS n FROM sales GROUP BY region ORDER BY region";
    return route.fulfill({ json: { choices: [{ message: { content: JSON.stringify({ sql, explanation: "Counts rows per region." }) } }] } });
  });
  await page.goto("/");
  await page.mouse.click(2, 2); // first interaction starts loading the engine
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByLabel(/api key/i).fill("sk-test-not-real");
  await page.locator("#q").fill("count per region");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /not allowed/ })).toBeVisible({ timeout: 30_000 });
  bad = false;
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByTestId("result").getByText("AI-generated")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("result").getByRole("row")).toHaveCount(5);
});

test("a runaway query is stopped after the timeout and the app recovers", async ({ page }) => {
  test.setTimeout(180_000);
  let sql = "SELECT count(*) AS n FROM sales a, sales b, sales c, sales d WHERE sqrt(a.units * b.unit_price) + ln(c.units * d.unit_price + 1) + exp(a.units / (b.units + 1.0)) > power(d.units + 1, 3) * 1000";
  await page.route("https://api.openai.com/**", (route) =>
    route.fulfill({ json: { choices: [{ message: { content: JSON.stringify({ sql, explanation: "Heavy join." }) } }] } }));
  await page.goto("/");
  await page.mouse.click(2, 2); // first interaction starts loading the engine
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByLabel(/api key/i).fill("sk-test-not-real");
  await page.locator("#q").fill("heavy");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /longer than 15 s/ })).toBeVisible({ timeout: 60_000 });
  sql = "SELECT region, COUNT(*) AS n FROM sales GROUP BY region ORDER BY region";
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByTestId("result").getByText("AI-generated")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("result").getByRole("row")).toHaveCount(5);
});

test("dollar-quoted file/URL reads from the model are rejected before reaching DuckDB", async ({ page }) => {
  const sqls = ["SELECT count(*) AS n FROM $$sales.csv$$", "SELECT $$'$$, (SELECT count(*) FROM read_csv('sales.csv')) AS n, $$'$$"];
  await page.route("https://api.openai.com/**", (route) =>
    route.fulfill({ json: { choices: [{ message: { content: JSON.stringify({ sql: sqls[0], explanation: "x" }) } }] } }));
  await page.goto("/");
  await page.mouse.click(2, 2); // first interaction starts loading the engine
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByLabel(/api key/i).fill("sk-test-not-real");
  await page.locator("#q").fill("file read");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /not allowed/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("result")).toHaveCount(0);
});
