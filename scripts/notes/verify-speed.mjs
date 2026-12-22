// Slow-3G + 4x CPU comparison: round-1 deployment (before) vs round-2 deployment (after).
// Run: node scripts/notes/verify-speed.mjs
// Before numbers are cached in data/notes-speed-before.json after the first measurement so
// later runs only re-measure the new deployment.
// Output: data/notes-speed.json, data/notes-speed.md

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { chromium, devices } from "@playwright/test";
import { DATA_DIR } from "./lib.mjs";

const AFTER = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const BEFORE = (process.env.NOTES_BEFORE_URL || "https://cs-commerce-students-9guypyt47-lucki-linesh.vercel.app").replace(/\/+$/, "");

export const ROUTES = [
  { key: "home", label: "Home", path: "/" },
  { key: "class", label: "Class page", path: "/classes/11" },
  { key: "subject", label: "Subject page", path: "/classes/11/subjects/accountancy" },
  { key: "chapter", label: "Chapter page", path: "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement" },
  { key: "pyqs", label: "PYQs", path: "/classes/12/papers" },
  { key: "search", label: "Search", path: "/search" },
];

async function measure(browser, base, path) {
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 2000,
    downloadThroughput: Math.round((400 * 1024) / 8),
    uploadThroughput: Math.round((400 * 1024) / 8),
    connectionType: "cellular3g",
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.__lcp = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    } catch {}
  });
  const t0 = Date.now();
  let status = 0;
  let error = null;
  try {
    const res = await page.goto(base + path, { waitUntil: "load", timeout: 240_000 });
    status = res?.status() || 0;
    await page.locator("h1").first().waitFor({ state: "visible", timeout: 120_000 });
  } catch (e) {
    error = String(e).slice(0, 300);
  }
  const headingMs = Date.now() - t0;
  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const res = performance.getEntriesByType("resource");
    const lcpEntries = performance.getEntriesByType("largest-contentful-paint");
    const lcp = Math.max(window.__lcp || 0, lcpEntries.length ? lcpEntries[lcpEntries.length - 1].startTime : 0);
    const sum = (list) => list.reduce((n, r) => n + (r.transferSize || 0), 0);
    const js = res.filter((r) => /\.js(\?|$)/.test(r.name));
    const css = res.filter((r) => /\.css(\?|$)/.test(r.name));
    return {
      lcpMs: Math.round(lcp),
      dclMs: Math.round(nav?.domContentLoadedEventEnd || 0),
      loadMs: Math.round(nav?.loadEventEnd || 0),
      requests: res.length + 1,
      transferBytes: sum(res) + (nav?.transferSize || 0),
      htmlBytes: nav?.transferSize || 0,
      jsBytes: sum(js),
      cssBytes: sum(css),
      h1: document.querySelector("h1")?.textContent?.trim() || "",
    };
  });
  await context.close();
  return { status, error, headingMs, ...perf };
}

const beforeCachePath = `${DATA_DIR}/notes-speed-before.json`;
const browser = await chromium.launch();
const results = [];

if (existsSync(beforeCachePath) && !process.env.NOTES_REMEASURE_BEFORE) {
  const cached = JSON.parse(await readFile(beforeCachePath, "utf8"));
  for (const route of ROUTES) {
    console.log("after ", route.key);
    const after = await measure(browser, AFTER, route.path);
    results.push({ ...route, before: cached[route.key], after });
    console.log(route.key, "before load", cached[route.key].loadMs, "after load", after.loadMs, "LCP", after.lcpMs, "JS", after.jsBytes);
  }
} else {
  for (const route of ROUTES) {
    console.log("before", route.key);
    const before = await measure(browser, BEFORE, route.path);
    console.log("after ", route.key);
    const after = await measure(browser, AFTER, route.path);
    results.push({ ...route, before, after });
    console.log(route.key, "before", before.loadMs, "after", after.loadMs, "LCP", after.lcpMs, "JS", after.jsBytes);
  }
  const cache = Object.fromEntries(results.map((r) => [r.key, r.before]));
  await writeFile(beforeCachePath, JSON.stringify(cache, null, 2) + "\n", "utf8");
}
await browser.close();

const now = new Date().toUTCString();
const data = { generatedAt: now, before: BEFORE, after: AFTER, profile: "Slow 3G 400 kbps / 2000 ms RTT + 4x CPU throttle, Pixel 7 viewport", routes: results };
const f = (n) => (n == null ? "-" : n.toLocaleString("en-US"));
const s = (n) => (n == null ? "-" : (n / 1000).toFixed(1) + " s");
const md = [
  "# Speed before and after (slow 3G + 4x CPU, phone)",
  "",
  `Generated ${now}. Profile: ${data.profile}.`,
  `Before: ${BEFORE} (round 1, commit 7b1d123). After: ${AFTER} (round 2).`,
  "",
  "| Route | Before: LCP | Before: load | Before: DCL | Before: requests / bytes / JS | After: LCP | After: load | After: DCL | After: requests / bytes / JS |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...results.map((r) => `| ${r.label} (\`${r.path}\`) | ${s(r.before.lcpMs)} | ${s(r.before.loadMs)} | ${s(r.before.dclMs)} | ${r.before.requests} / ${f(r.before.transferBytes)} / ${f(r.before.jsBytes)} | ${s(r.after.lcpMs)} | ${s(r.after.loadMs)} | ${s(r.after.dclMs)} | ${r.after.requests} / ${f(r.after.transferBytes)} / ${f(r.after.jsBytes)} |`),
  "",
  "Load = browser load event, LCP = largest contentful paint, DCL = DOMContentLoaded. Requests include the HTML document. Bytes are all transferred bytes (HTML + subresources) from the Performance API; JS is the transferred bytes of script resources.",
  "",
  "Chapter targets (2.2): LCP under 2.5 s, load under 5 s, DCL under 2 s, under 150 KB transferred, under 120 KB JS gzipped.",
  "",
].join("\n");
await writeFile(`${DATA_DIR}/notes-speed.json`, JSON.stringify(data, null, 2) + "\n", "utf8");
await writeFile(`${DATA_DIR}/notes-speed.md`, md, "utf8");
console.log("wrote data/notes-speed.md");
