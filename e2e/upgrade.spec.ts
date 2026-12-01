import { test, expect, type Page } from "@playwright/test";

const open = async (page: Page, hash = "") => { await page.goto("/" + hash); await page.mouse.click(2, 2); };
const bomb = "SELECT count(*) AS n FROM sales a, sales b, sales c, sales d WHERE sqrt(a.units * b.unit_price) + ln(c.units * d.unit_price + 1) + exp(a.units / (b.units + 1.0)) > power(d.units + 1, 3) * 1000";

test("Cancel stops a running query, the app recovers and a late answer is not shown", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page);
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "SQL editor" }).click();
  await page.locator("#sql").fill(bomb);
  await page.getByRole("button", { name: "Run SQL" }).click();
  const t0 = Date.now();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Run SQL" })).toBeVisible();
  await expect(page.getByText(/Cancelled\./)).toBeVisible();
  expect(Date.now() - t0).toBeLessThan(10_000); // far below the 15 s timeout
  await expect(page.getByTestId("result")).toHaveCount(0);
  await page.locator("#sql").fill("SELECT region, COUNT(*) AS n FROM sales GROUP BY region ORDER BY region");
  await page.getByRole("button", { name: "Run SQL" }).click();
  await expect(page.getByTestId("result").getByRole("row")).toHaveCount(5, { timeout: 60_000 });
  await expect(page.getByTestId("error")).toHaveCount(0);
});

test("what-changed cards are computed, labelled, and explain the biggest contributor", async ({ page }) => {
  await open(page);
  const cards = page.getByTestId("change-cards");
  await expect(cards.getByText("Computed from your data, not AI-written")).toBeVisible({ timeout: 90_000 });
  await expect(cards.getByText(/Revenue (rose|fell)/)).toBeVisible({ timeout: 60_000 });
  await expect(cards.getByText(/Biggest contributor: .* = .*of the change/).first()).toBeVisible();
  await page.getByRole("button", { name: "SaaS metrics" }).click();
  await expect(cards.getByText(/MRR (rose|fell)/)).toBeVisible({ timeout: 60_000 });
  // empty state: a CSV without dates
  await page.getByLabel("Upload CSV file").setInputFiles({ name: "plain.csv", mimeType: "text/csv", buffer: Buffer.from("name,score\nA,1\nB,2\n") });
  await expect(page.getByTestId("change-empty")).toContainText("No date column", { timeout: 30_000 });
});

for (const width of [360, 1280]) {
  test(`a 5000-character CSV header does not scroll the page sideways (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
    const long = "x".repeat(5000);
    await page.getByLabel("Upload CSV file").setInputFiles({ name: "wide.csv", mimeType: "text/csv", buffer: Buffer.from(`${long},b\n1,2\n3,4\n`) });
    await expect(page.getByRole("button", { name: /^wide · 2 rows/ })).toBeVisible({ timeout: 60_000 });
    await page.getByText("Data profile: types, missing values, outliers").click();
    await expect(page.getByTestId("profile-summary")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "SQL editor" }).click();
    await page.locator("#sql").fill("SELECT * FROM wide");
    await page.getByRole("button", { name: "Run SQL" }).click();
    await expect(page.getByTestId("result")).toBeVisible({ timeout: 30_000 });
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
  });
}

test("print report shows only the pinned board, on one page", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "page.pdf is Chromium only");
  test.setTimeout(120_000);
  await open(page);
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByRole("button", { name: "Print report" })).toHaveCount(0);
  for (const q of ["How does monthly revenue change over the year?", "Which region earns the most revenue?"]) {
    await page.getByRole("button", { name: q }).click();
    await expect(page.getByTestId("result").getByRole("heading", { name: q })).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Pin to my dashboard" }).click();
  }
  await expect(page.getByTestId("pinned-board").getByRole("img")).toHaveCount(2, { timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Print report" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("print-header")).toBeVisible();
  await expect(page.getByTestId("print-header")).toContainText("InsightBoard report: Retail sales");
  await expect(page.getByTestId("result")).toBeHidden();
  await expect(page.getByTestId("change-cards")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print report" })).toBeHidden();
  const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(1);
});
