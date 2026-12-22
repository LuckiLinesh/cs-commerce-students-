import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

function collectErrors(page: import("@playwright/test").Page) {
  const problems: string[] = [];
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // External network failures are environment issues, not app errors.
      if (/Failed to load resource|net::ERR_|favicon/.test(text)) return;
      problems.push(`console: ${text}`);
    }
  });
  return problems;
}

test.describe("Client behaviour under the static CSP", () => {
  test("landing page renders with no CSP violations and no page errors", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse Class 11 notes" })).toBeVisible();
    // No decorative hero visual: the hero is type and buttons only.
    await expect(page.locator("main canvas")).toHaveCount(0);
    await expect(page.locator("main svg")).toHaveCount(0);
    await page.waitForTimeout(600);
    expect(problems.filter((p) => /Content Security Policy|Refused to/i.test(p))).toEqual([]);
    expect(problems).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });

  test("Ctrl+K search opens, finds a subject and navigates to it", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/");
    await page.keyboard.press("Control+K");
    const dialog = page.getByRole("dialog", { name: "Search", exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Search" }).fill("Accountancy");
    await dialog.getByRole("button", { name: /Accountancy/ }).first().click();
    await page.waitForURL("**/classes/11/subjects/accountancy");
    await expect(page.getByRole("heading", { level: 1, name: "Accountancy" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("class pages list exactly the manifest subjects as name-and-arrow rows", async ({ page }) => {
    await page.goto("/classes/11");
    await expect(page.getByRole("heading", { level: 1, name: "Class 11" })).toBeVisible();
    const c11 = await page.locator('main a[href^="/classes/11/subjects/"] > span:first-child').allTextContents();
    expect(c11.map((t) => t.trim())).toEqual([
      "Accountancy",
      "Business Studies",
      "Economics",
      "English Core",
      "Entrepreneurship",
      "Informatics Practices",
      "Information Technology",
    ]);
    await expect(page.locator("main p")).toHaveCount(0);
    await expect(page.getByText(/chapter so far|coming soon|chapters/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Switch class" })).toHaveCount(0);

    await page.goto("/classes/12");
    await expect(page.getByRole("heading", { level: 1, name: "Class 12" })).toBeVisible();
    const c12 = await page.locator('main a[href^="/classes/12/subjects/"] > span:first-child').allTextContents();
    expect(c12.map((t) => t.trim())).toEqual([
      "Accountancy",
      "Business Studies",
      "Introductory Macroeconomics",
      "Indian Economic Development",
      "English Core",
      "Entrepreneurship",
      "Informatics Practices",
      "Information Technology",
    ]);
    // The split Economics libraries are real links now, one per book.
    await expect(page.locator('main a[href="/classes/12/subjects/introductory-macroeconomics"]')).toHaveCount(1);
    await expect(page.locator('main a[href="/classes/12/subjects/indian-economic-development"]')).toHaveCount(1);
    // A subject that does not exist is still a real 404.
    const missing = await page.goto("/classes/11/subjects/marketing");
    expect(missing?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });

  test("subject page renders the chapter list with no errors", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/classes/11/subjects/economics");
    await expect(page.getByRole("heading", { level: 1, name: "Economics" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Statistics for Economics" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Introductory Microeconomics" })).toBeVisible();
    expect(problems).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });
});
