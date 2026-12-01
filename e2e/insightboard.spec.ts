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
