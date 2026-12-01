import { test, expect } from "@playwright/test";

test("demo question runs real SQL in DuckDB-WASM and shows chart + table; saved question persists", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "Which region earns the most revenue?" }).click();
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
