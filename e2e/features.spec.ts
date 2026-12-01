import { test, expect, type Page } from "@playwright/test";

const open = async (page: Page, hash = "") => { await page.goto("/" + hash); await page.mouse.click(2, 2); };
const csv = (name: string, text: string) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

test("gallery: SaaS dataset has its own dashboard, recorded questions and follow-ups", async ({ page }) => {
  await open(page);
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "SaaS metrics" }).click();
  await expect(page.getByText(/saas: 162 rows/)).toBeVisible({ timeout: 30_000 });
  const dash = page.getByTestId("auto-dashboard");
  await expect(dash.getByText("MRR (latest month)")).toBeVisible({ timeout: 30_000 });
  await expect(dash.getByRole("img", { name: /chart of mrr by month/i })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "What is the churn rate by plan?" }).click();
  const result = page.getByTestId("result");
  await expect(result.getByRole("img", { name: /bar chart/i })).toBeVisible({ timeout: 30_000 });
  await result.getByRole("button", { name: "Show churn by region instead" }).click();
  await expect(result.getByRole("heading", { name: "Show churn by region instead" })).toBeVisible({ timeout: 30_000 });
  await expect(result.getByRole("row")).toHaveCount(4); // header + 3 regions
});

test("chart type switcher, PNG export, explain this result", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "How does monthly revenue change over the year?" }).click();
  const result = page.getByTestId("result");
  await expect(result.getByRole("img", { name: /area chart|line chart/i })).toBeVisible({ timeout: 60_000 });
  await result.getByRole("button", { name: "Bar", exact: true }).click();
  await expect(result.getByRole("img", { name: /^Bar chart/ })).toBeVisible();
  const dl = page.waitForEvent("download");
  await result.getByRole("button", { name: "Download PNG" }).click();
  expect((await dl).suggestedFilename()).toBe("insightboard-chart.png");
  await result.getByRole("button", { name: "Explain this result" }).click();
  await expect(page.getByTestId("insight")).toContainText(/highest revenue/i);
});

test("SQL editor runs through the guard; bypasses are rejected", async ({ page }) => {
  await open(page);
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "SQL editor" }).click();
  await page.locator("#sql").fill("SELECT region, COUNT(*) AS n FROM sales GROUP BY region ORDER BY n DESC");
  await page.getByRole("button", { name: "Run SQL" }).click();
  const result = page.getByTestId("result");
  await expect(result.getByText("Your SQL")).toBeVisible({ timeout: 30_000 });
  await expect(result.getByRole("row")).toHaveCount(5);
  for (const bad of ["SELECT * FROM read_csv('/etc/passwd')", "SELECT * FROM sales; DROP TABLE sales", "SELECT * FROM \"read_csv\"('x')", "SELECT $$x$$"]) {
    await page.locator("#sql").fill("SELECT COUNT(*) AS n FROM sales");
    await page.getByRole("button", { name: "Run SQL" }).click();
    await expect(result.getByRole("cell", { name: "288" })).toBeVisible();
    await page.locator("#sql").fill(bad);
    await page.getByRole("button", { name: "Run SQL" }).click();
    await expect(page.getByTestId("error")).toBeVisible();
    await expect(result).toBeHidden();
  }
});

test("upload two CSVs, join them, profile data quality, auto dashboard", async ({ page }) => {
  await open(page);
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  const orders = "order_id,customer_id,day,amount\n" + Array.from({ length: 20 }, (_, i) => `${i + 1},${(i % 3) + 1},2025-01-${String(i + 1).padStart(2, "0")},${i === 19 ? 5000 : 10 + i}`).join("\n") + "\n21,1,2025-02-01,\n";
  const customers = "customer_id,name,city\n1,Ada,London\n2,Grace,New York\n3,Linus,Helsinki\n";
  await page.getByLabel("Upload CSV file").setInputFiles([csv("orders.csv", orders), csv("customers.csv", customers)]);
  await expect(page.getByTestId("join-hint")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: /^orders · 21 rows/ })).toBeVisible();
  await page.getByRole("button", { name: /^customers · 3 rows/ }).click();
  await page.getByRole("button", { name: /^orders · 21 rows/ }).click();
  const dash = page.getByTestId("auto-dashboard");
  await expect(dash.getByText("Total amount")).toBeVisible({ timeout: 30_000 });
  await expect(dash.getByRole("img", { name: /chart of amount over time|chart of amount/i }).first()).toBeVisible();
  await page.getByText("Data profile: types, missing values, outliers").click();
  await expect(page.getByTestId("profile-summary")).toContainText("amount", { timeout: 30_000 });
  await page.getByRole("button", { name: "SQL editor" }).click();
  await page.locator("#sql").fill('SELECT c.city, SUM(o.amount) AS total FROM orders o JOIN customers c ON o.customer_id = c.customer_id GROUP BY c.city ORDER BY total DESC');
  await page.getByRole("button", { name: "Run SQL" }).click();
  const result = page.getByTestId("result");
  await expect(result.getByRole("row")).toHaveCount(4, { timeout: 30_000 });
  await expect(result.getByRole("cell", { name: "London" })).toBeVisible();
  await page.getByRole("button", { name: "Remove table customers" }).click();
  await expect(page.getByRole("button", { name: /^customers/ })).toHaveCount(0);
});

test("pin to dashboard, history, and a shared link reopens the dashboard", async ({ page, context, browserName }) => {
  await open(page);
  await page.getByRole("button", { name: "Which region earns the most revenue?" }).click();
  const result = page.getByTestId("result");
  await expect(result.getByRole("img", { name: /bar chart/i })).toBeVisible({ timeout: 60_000 });
  await result.getByRole("button", { name: "Pin to my dashboard" }).click();
  const mine = page.getByTestId("my-dashboard");
  await expect(mine.getByTestId("pinned-board")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Which region earns the most revenue\?/ }).last()).toBeVisible();
  await mine.getByRole("button", { name: "Copy share link" }).click();
  const url = await page.locator("#share").inputValue();
  expect(url).toContain("#b=");
  const other = await context.newPage();
  await other.addInitScript(() => localStorage.clear());
  await other.goto(url);
  await expect(other.getByText(/Opened a shared dashboard/)).toBeVisible({ timeout: 90_000 });
  await expect(other.getByTestId("pinned-board").getByRole("img", { name: /bar chart/i })).toBeVisible({ timeout: 30_000 });
  void browserName;
});

test("a tampered share link cannot run forbidden SQL", async ({ page }) => {
  const bad = Buffer.from(JSON.stringify({ d: "sales", p: [["Evil", "SELECT * FROM read_csv('/etc/passwd')", "bar"]] })).toString("base64url");
  await page.goto("/#b=" + bad);
  await expect(page.getByTestId("pinned-board").getByRole("alert")).toContainText(/blocked or failed/, { timeout: 90_000 });
});

test("polish: no CSP violations, early click loads data, sales.csv upload keeps the sample, empty own key message", async ({ page }) => {
  const bad: string[] = [];
  page.on("console", (m) => { if (/content security policy|refused to/i.test(m.text())) bad.push(m.text()); });
  await page.goto("/");
  await page.mouse.click(2, 2); // immediately, possibly before hydration
  await expect(page.getByText(/sales: 288 rows/)).toBeVisible({ timeout: 90_000 });
  await page.getByLabel("Upload CSV file").setInputFiles(csv("sales.csv", "a,b\n1,2\n3,4\n"));
  await expect(page.getByRole("button", { name: /^sales_2 · 2 rows/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: /^sales · 288 rows/ })).toBeVisible();
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.locator("#q").fill("anything");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByTestId("error")).toContainText(/Enter your API key/);
  expect(bad).toEqual([]);
});
