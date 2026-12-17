// Captures before/after screenshots for landing, a subject page and the logged-in dashboard.
// Usage: node scripts/capture-screenshots.mjs <baseUrl> <label>
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.argv[2];
const label = process.argv[3] || "after";
if (!base) throw new Error("base url required");

const env = {};
for (const line of fs.readFileSync(".env.test.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const email = env.E2E_STUDENT_A_EMAIL;
const password = env.CS_TEST_PASSWORD;

const out = path.resolve("screenshots", label);
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
async function shoot(context, name, fn) {
  const page = await context.newPage();
  try {
    await fn(page);
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: false });
    console.log("saved", name);
  } finally {
    await page.close();
  }
}

// Desktop light
const light = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
await shoot(light, "landing-desktop-light", (p) => p.goto(base + "/", { waitUntil: "networkidle" }));
await shoot(light, "subject-desktop-light", (p) => p.goto(base + "/classes/11/subjects/accountancy", { waitUntil: "networkidle" }));

// Logged-in dashboard (light then dark)
const auth = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
const login = await auth.newPage();
await login.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: 60_000 });
await login.locator("#email").waitFor({ timeout: 60_000 });
await login.waitForTimeout(3000); // let client-side hydration finish on the older live build
await login.locator("#email").fill(email);
await login.locator("#pw").fill(password);
await login.getByRole("button", { name: "Continue with email" }).click();
await login.waitForURL((u) => new URL(u).pathname === "/dashboard", { timeout: 90_000 });
await login.close();
await shoot(auth, "dashboard-desktop-light", async (p) => {
  await p.goto(base + "/dashboard", { waitUntil: "networkidle" });
  const lightBtn = p.getByRole("button", { name: "Light appearance" });
  if (await lightBtn.count()) { await lightBtn.first().click(); await p.waitForTimeout(500); }
});
{
  const p = await auth.newPage();
  await p.goto(base + "/dashboard", { waitUntil: "networkidle" });
  const darkBtn = p.getByRole("button", { name: "Dark appearance" });
  if (await darkBtn.count()) { await darkBtn.first().click(); await p.waitForTimeout(600); }
  else { await p.evaluate(() => localStorage.setItem("cs-theme", "dark")); await p.reload({ waitUntil: "networkidle" }); }
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(out, "dashboard-desktop-dark.png") });
  await p.close();
  console.log("saved dashboard-desktop-dark");
}
await auth.close();

// Landing dark
const dark = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
await shoot(dark, "landing-desktop-dark", (p) => p.goto(base + "/", { waitUntil: "networkidle" }));
await dark.close();

// Mobile 375
const mobile = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "light" });
await shoot(mobile, "landing-mobile-light", (p) => p.goto(base + "/", { waitUntil: "networkidle" }));
await shoot(mobile, "subject-mobile-light", (p) => p.goto(base + "/classes/11/subjects/accountancy", { waitUntil: "networkidle" }));
await mobile.close();

await browser.close();
console.log("done", out);
