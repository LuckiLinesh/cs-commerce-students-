// Slow-3G + 4x CPU measurement of the deployed notes routes.
// Run: node scripts/notes/verify-speed.mjs
// Output: data/notes-speed.json, data/notes-speed.md
//
// "Before" is the chapter-page measurement recorded against round 1 (commit 7b1d123)
// in data/notes-site-proof.md at that commit: load 13,029 ms, heading visible 13,068 ms,
// DOMContentLoaded 4,452 ms, 20 requests, 211,225 bytes transferred, HTML 10,362 bytes.
// Round 1 did not record LCP, JS bytes or the other five routes; those cells say "not recorded"
// rather than being estimated. The round-1 deployment URL now sits behind Vercel login, so it
// cannot be re-measured.

import { writeFile } from "node:fs/promises";
import { chromium, devices } from "@playwright/test";
import { DATA_DIR } from "./lib.mjs";

const AFTER = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");

const ROUTES = [
  { key: "home", label: "Home", path: "/" },
  { key: "class", label: "Class page", path: "/classes/11" },
  { key: "subject", label: "Subject page", path: "/classes/11/subjects/accountancy" },
  { key: "chapter", label: "Chapter page", path: "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement" },
  { key: "pyqs", label: "PYQs", path: "/classes/12/papers" },
  { key: "search", label: "Search", path: "/search?q=business" },
];

// Recorded on the round-1 deployment (commit 7b1d123) from data/notes-site-proof.md / .json.
const BEFORE_CHAPTER = {
  loadMs: 13029,
  headingMs: 13068,
  dclMs: 4452,
  requests: 20,
  transferBytes: 211225,
  htmlBytes: 10362,
  lcpMs: null,
  jsBytes: null,
  source: "round 1 commit 7b1d123, data/notes-site-proof.md",
};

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
  // Cold cache: fresh browser context, and disable the HTTP cache for this page.
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  const t0 = Date.now();
  let status = 0;
  let error = null;
  try {
    const res = await page.goto(base + path, { waitUntil: "load", timeout: 240_000 });
    status = res?.status() || 0;
    await page.locator("h1").first().waitFor({ state: "visible", timeout: 120_000 });
    // Let LCP settle after load.
    await page.waitForTimeout(800);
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
      responseEndMs: Math.round(nav?.responseEnd || 0),
      requests: res.length + 1,
      transferBytes: sum(res) + (nav?.transferSize || 0),
      htmlBytes: nav?.transferSize || 0,
      jsBytes: sum(js),
      jsDecodedBytes: js.reduce((n, r) => n + (r.decodedBodySize || 0), 0),
      cssBytes: sum(css),
      h1: document.querySelector("h1")?.textContent?.trim() || "",
    };
  });
  await context.close();
  return { status, error, headingMs, ...perf };
}

const browser = await chromium.launch();
const results = [];
for (const route of ROUTES) {
  console.log("after", route.key);
  const after = await measure(browser, AFTER, route.path);
  results.push({ ...route, before: route.key === "chapter" ? BEFORE_CHAPTER : null, after });
  console.log(route.key, "load", after.loadMs, "dcl", after.dclMs, "lcp", after.lcpMs, "req", after.requests, "bytes", after.transferBytes, "js", after.jsBytes);
}
await browser.close();

const now = new Date().toUTCString();
const data = { generatedAt: now, after: AFTER, profile: "Slow 3G 400 kbps / 2000 ms RTT + 4x CPU throttle, cold cache, Pixel 7 viewport", routes: results };
const f = (n) => (n == null ? "not recorded" : n.toLocaleString("en-US"));
const s = (n) => (n == null ? "not recorded" : (n / 1000).toFixed(1) + " s");
const md = [
  "# Speed before and after (slow 3G + 4x CPU, phone)",
  "",
  `Generated ${now}. Profile: ${data.profile}.`,
  `After: ${AFTER} (round 2, inline critical CSS). Before: chapter page from the round-1 run recorded in data/notes-site-proof.md at commit 7b1d123; the round-1 deployment now sits behind Vercel login, and the other routes were not measured in round 1.`,
  "",
  "| Route | Before: LCP | Before: load | Before: DCL | Before: requests / bytes / JS | After: LCP | After: load | After: DCL | After: requests / bytes / JS |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...results.map((r) => {
    const b = r.before;
    const before = b ? `${s(b.lcpMs)} | ${s(b.loadMs)} | ${s(b.dclMs)} | ${b.requests} / ${f(b.transferBytes)} / ${f(b.jsBytes)}` : "not recorded | not recorded | not recorded | not recorded";
    const a = r.after;
    const after = `${s(a.lcpMs)} | ${s(a.loadMs)} | ${s(a.dclMs)} | ${a.requests} / ${f(a.transferBytes)} / ${f(a.jsBytes)}`;
    return `| ${r.label} (\`${r.path}\`)${b ? ` [before source: ${b.source}]` : ""} | ${before} | ${after} |`;
  }),
  "",
  "Load = browser load event, LCP = largest contentful paint, DCL = DOMContentLoaded. Requests include the HTML document. Bytes are all transferred bytes (HTML + subresources) from the Performance API; JS is the transferred bytes of script resources.",
  "",
  "Chapter targets (brief 2.2): LCP under 2.5 s, load under 5 s, DOMContentLoaded under 2 s, under 150 KB transferred, under 120 KB JS gzipped. The after chapter row: " +
    (() => {
      const a = results.find((r) => r.key === "chapter").after;
      return `LCP ${s(a.lcpMs)} (${a.lcpMs < 2500 ? "met" : "missed"}), load ${s(a.loadMs)} (${a.loadMs < 5000 ? "met" : "missed"}), DCL ${s(a.dclMs)} (${a.dclMs < 2000 ? "met" : "missed"}), transferred ${f(a.transferBytes)} bytes (${a.transferBytes < 150000 ? "met" : "missed"}), JS ${f(a.jsBytes)} bytes (${a.jsBytes < 120000 ? "met" : "missed"}).`;
    })(),
  "",
].join("\n");
await writeFile(`${DATA_DIR}/notes-speed.json`, JSON.stringify(data, null, 2) + "\n", "utf8");
await writeFile(`${DATA_DIR}/notes-speed.md`, md, "utf8");
console.log("wrote data/notes-speed.md");
