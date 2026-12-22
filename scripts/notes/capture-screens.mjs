// Captures proof screenshots of the deployed site into data/screens/.
// Run: node scripts/notes/capture-screens.mjs
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, devices } from "@playwright/test";
import { DATA_DIR } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const dir = path.join(DATA_DIR, "screens");
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();

const targets = [
  ["home", "/"],
  ["class-11", "/classes/11"],
  ["class-12", "/classes/12"],
  ["subject-accountancy-11", "/classes/11/subjects/accountancy"],
  ["subject-intro-macro-12", "/classes/12/subjects/introductory-macroeconomics"],
  ["subject-ip-12", "/classes/12/subjects/informatics-practices"],
  ["subject-entrepreneurship-11", "/classes/11/subjects/entrepreneurship"],
  ["chapter-brs-full", "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement"],
  ["pyqs", "/classes/12/papers"],
  ["pyqs-accountancy", "/classes/12/subjects/accountancy/papers"],
  ["signup", "/signup"],
];

for (const [name, vp] of [["phone360", { viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ["desktop", { viewport: { width: 1440, height: 900 } }]]) {
  const ctx = await browser.newContext(vp);
  const page = await ctx.newPage();
  for (const [label, p] of targets) {
    if (name === "desktop" && !["home", "chapter-brs-full", "class-11", "class-12", "pyqs", "pyqs-accountancy"].includes(label)) continue;
    await page.goto(SITE + p, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(300);
    const file = path.join(dir, `${label}-${name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log("wrote", path.relative(process.cwd(), file));
  }
  await ctx.close();
}
await browser.close();
