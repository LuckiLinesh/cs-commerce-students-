import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signIn, EMAIL_A, hasAccounts, expectNoHorizontalOverflow } from "./helpers";

async function scan(page: import("@playwright/test").Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const violations = results.violations.map(v => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 4).map(n => n.target.join(" ")),
  }));
  expect(violations, `${label} has WCAG AA violations:\n${JSON.stringify(violations, null, 2)}`).toEqual([]);
}

test.describe("Accessibility (WCAG 2.1/2.2 AA)", () => {
  for (const path of [
    "/",
    "/classes/11",
    "/classes/12",
    "/classes/11/subjects/accountancy",
    "/classes/11/subjects/economics",
    "/classes/11/subjects/entrepreneurship",
    "/classes/11/subjects/informatics-practices",
    "/classes/12/subjects/introductory-macroeconomics",
    "/classes/12/subjects/indian-economic-development",
    "/classes/12/subjects/entrepreneurship",
    "/classes/12/subjects/informatics-practices",
    "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement",
    "/classes/12/papers",
    "/classes/12/subjects/accountancy/papers",
    "/search",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ]) {
    test(`axe scan: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForTimeout(400);
      await scan(page, path);
      await expectNoHorizontalOverflow(page);
    });
  }

  test("keyboard focus is always visible", async ({ page }) => {
    await page.goto("/");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { tag: el.tagName, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, boxShadow: cs.boxShadow };
      });
      expect(outline, "focused element exists").not.toBeNull();
      const visible = (outline!.outlineStyle !== "none" && parseFloat(outline!.outlineWidth) >= 2) || outline!.boxShadow !== "none";
      expect(visible, `focus indicator missing on ${JSON.stringify(outline)}`).toBe(true);
    }
  });

  test("logged-in dashboard passes axe and has no horizontal overflow at this viewport", async ({ page }) => {
    test.skip(!hasAccounts, "test accounts not configured");
    await signIn(page, EMAIL_A);
    await expect(page.getByRole("heading", { name: "My subjects" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Accountancy", level: 3 })).toBeVisible();
    await page.waitForTimeout(400);
    await scan(page, "dashboard");
    await expectNoHorizontalOverflow(page);
  });
});
