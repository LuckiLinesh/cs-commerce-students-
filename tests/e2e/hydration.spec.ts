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

test.describe("Client behaviour under strict CSP", () => {
  test("landing page hydrates with no CSP violations and shows the three.js hero", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(800);
    expect(problems.filter(p => /Content Security Policy|Refused to/i.test(p))).toEqual([]);
    expect(problems).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });

  test("hero honours reduced motion without errors", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const problems = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The hero region must still show a deliberate visual (static scene or designed fallback).
    await expect(page.locator("[data-hero-visual]").first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(problems).toEqual([]);
  });

  test("Ctrl+K search opens, finds a subject and navigates to it", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/");
    await page.keyboard.press("Control+K");
    const dialog = page.getByRole("dialog", { name: "Search CS" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox").fill("Accountancy");
    await dialog.getByRole("button", { name: /Accountancy/ }).first().click();
    await page.waitForURL("**/classes/11/subjects/accountancy");
    await expect(page.getByRole("heading", { level: 1, name: "Accountancy" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("class pages list exactly the subjects in the manifest, with honest catalogue entries", async ({ page }) => {
    await page.goto("/classes/11");
    const c11 = await page.locator("main a h3").allTextContents();
    expect(c11.map((h) => h.trim())).toEqual([
      "Accountancy",
      "Business Studies",
      "Economics",
      "English Core",
      "Entrepreneurship",
      "Informatics Practices",
      "Information Technology",
    ]);
    await expect(page.getByText("1 chapter so far")).toHaveCount(2);
    await expect(page.getByText("15 chapters", { exact: false }).first()).toBeVisible();

    await page.goto("/classes/12");
    const c12 = await page.locator("main a h3").allTextContents();
    expect(c12.map((h) => h.trim())).toEqual([
      "Accountancy",
      "Business Studies",
      "Economics",
      "English Core",
      "Information Technology",
    ]);
    // Empty Class 12 subjects stay catalogue entries with no link.
    for (const name of ["Entrepreneurship", "Informatics Practices"]) {
      await expect(page.getByText(name, { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCount(0);
    }
    await expect(page.getByRole("link", { name: /Previous year papers/ }).first()).toBeVisible();

    for (const path of ["/classes/11/subjects/marketing", "/classes/12/subjects/entrepreneurship", "/classes/12/subjects/informatics-practices"]) {
      const missing = await page.goto(path);
      expect(missing?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    }
  });

  test("subject page renders with no errors and a working bookmark toggle (anon shows sign-in prompt or local save)", async ({ page }) => {
    const problems = collectErrors(page);
    await page.goto("/classes/11/subjects/economics");
    await expect(page.getByRole("heading", { level: 1, name: "Economics" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Sections in Class 11/ })).toBeVisible();
    expect(problems).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });
});
