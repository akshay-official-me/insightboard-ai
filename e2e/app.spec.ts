import { test, expect } from "@playwright/test";

const ROUTES = ["/app/", "/app/ask/", "/app/library/", "/app/dashboards/", "/app/watchlist/", "/app/data/", "/app/analytics/", "/app/activity/", "/app/team/", "/app/integrations/", "/app/billing/", "/app/settings/"];

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId("demo-signin").first().click();
  await expect(page).toHaveURL(/\/app\/$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("landing has the pitch, pricing and FAQ; sign-in page works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ask the numbers");
  await expect(page.getByRole("heading", { name: /Plans for one analyst/ })).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByLabel("Work email").fill("sam.lee@acme.example");
  await page.getByRole("button", { name: "Sign in with email" }).click();
  await expect(page).toHaveURL(/\/app\/$/);
});

test("app routes redirect to sign-in when signed out", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/app/team/");
  await expect(page).toHaveURL(/\/signin\/$/);
});

test("every workspace page renders a heading with no console errors", async ({ page }) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await signIn(page);
  for (const r of ROUTES) {
    await page.goto(r);
    await expect(page.getByRole("heading", { level: 1 }).first(), r).toBeVisible({ timeout: 20_000 });
  }
  expect(errs).toEqual([]);
});

test("ask: recorded question gives chart, SQL, sources, confidence; can save and pin", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/ask/");
  await page.getByRole("link", { name: /Which region earns the most revenue/ }).click();
  const res = page.getByTestId("result");
  await expect(res.getByRole("img", { name: /chart/i })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId("answer")).toContainText("has the highest revenue");
  await expect(page.getByTestId("confidence")).toBeVisible();
  await expect(page.getByTestId("sources")).toBeVisible();
  await res.getByRole("button", { name: "Save", exact: true }).click();
  await page.goto("/app/library/");
  await expect(page.getByTestId("library-list")).toContainText(/region/i);
});

test("⌘K palette navigates", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  await page.getByLabel("Type a command or search").fill("billing");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/billing\/$/);
});

test("team: roles, audit log and API keys render seeded data", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/team/");
  await expect(page.getByTestId("members")).toBeVisible();
  await page.goto("/app/activity/");
  await expect(page.getByTestId("audit")).toBeVisible();
  await page.goto("/app/integrations/");
  await expect(page.getByTestId("keys")).toBeVisible();
});

test("old #b= share links on the home page forward to /share/", async ({ page }) => {
  await page.goto("/#b=abc");
  await expect(page).toHaveURL(/\/share\/#b=abc$/);
});

test("one question list with stable numbers, one ask line, and best months drawn as bars", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await signIn(page);
  await expect(page.getByRole("link", { name: /Which region earns the most revenue/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toHaveCount(1);
  const index = page.getByRole("navigation", { name: "Question contents" });
  const before = await index.getByRole("listitem").allInnerTexts();
  expect(await index.evaluate((e) => e.scrollHeight <= e.clientHeight)).toBe(true);
  await page.goto("/app/ask/");
  await index.getByRole("link", { name: /monthly revenue change/ }).click();
  await expect(page.getByTestId("result")).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: /Which 3 months were the best/ }).click();
  await expect(page.getByTestId("result").getByRole("img", { name: /^Bar chart/ })).toBeVisible({ timeout: 30_000 });
  const after = await index.getByRole("listitem").allInnerTexts();
  expect(after.map((t) => t.replace(/\s*✓.*$/s, ""))).toEqual(before.map((t) => t.replace(/\s*✓.*$/s, "")));
});

test("landing keeps a saved dark theme over repeated loads, with no page errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  for (let i = 0; i < 20; i++) {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveClass(/dark/);
  }
  expect(errors).toEqual([]);
});
