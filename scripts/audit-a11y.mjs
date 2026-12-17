// Dumps WCAG A/AA axe violations for a set of pages on the local production build.
// Usage: node scripts/audit-a11y.mjs [baseUrl]
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

const base = process.argv[2] || "http://localhost:3100";
const envFile = ".env.test.local";
const env = {};
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) { const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2]; }
const PASSWORD = env.CS_TEST_PASSWORD;
const EMAIL_A = env.E2E_STUDENT_A_EMAIL;

const browser = await chromium.launch();

async function scan(page, path, label, theme) {
  if (theme) await page.emulateMedia({ colorScheme: theme });
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  console.log(`\n=== ${label || path} [${theme || "light"}] — ${r.violations.length} rule(s)`);
  for (const v of r.violations) {
    console.log(`  ${v.id} (${v.impact}) ${v.help} — ${v.nodes.length} node(s)`);
    for (const n of v.nodes.slice(0, 6)) console.log(`    ${n.target.join(" ")} :: ${(n.failureSummary || "").replace(/\n/g, " | ").slice(0, 220)}`);
  }
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
for (const p of ["/", "/classes/11", "/classes/11/subjects/accountancy", "/login", "/signup"]) {
  await scan(page, p, null, "light");
}
await scan(page, "/", "landing", "dark");
if (PASSWORD && EMAIL_A) {
  // sign in through the UI
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(base + "/login");
  await page.locator("#email").fill(EMAIL_A);
  await page.locator("#pw").fill(PASSWORD);
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page.waitForURL("**/dashboard", { timeout: 20000 });
  for (const p of ["/dashboard", "/dashboard/planner", "/dashboard/notes", "/dashboard/settings", "/dashboard/bookmarks", "/dashboard/notifications"]) {
    await scan(page, p, null, "light");
  }
  await scan(page, "/dashboard", "dashboard", "dark");
}
await browser.close();
