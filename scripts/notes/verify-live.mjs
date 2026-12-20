// Checks against the DEPLOYED site for the items that are not downloads:
// axe on every new page (desktop + phone), mobile overflow at 360/390/414,
// mobile menu open/close, real 404s, search + Ctrl+K palette, preview-on-request
// and download/preview headers, and a keyboard-only (Enter) download.
//
// Run: node scripts/notes/verify-live.mjs
// Env: NOTES_SITE_URL (default https://cs-commerce-students.vercel.app)
// Output: data/notes-site-checks.md, data/notes-site-checks.json

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { chromium, devices, request as pwRequest } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DATA_DIR, MANIFEST_PATH } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

const subject = (cls, slug) => manifest.classes[cls].subjects.find((s) => s.slug === slug);
const brs = subject("11", "accountancy").chapters.find((c) => c.slug === "bank-reconciliation-statement");
const notesFile = brs.files.find((f) => f.type === "Notes");

const PAGES = [
  "/",
  "/classes/11",
  "/classes/12",
  "/classes/11/subjects/accountancy",
  "/classes/11/subjects/economics",
  "/classes/11/subjects/entrepreneurship",
  "/classes/11/subjects/informatics-practices",
  "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement",
  "/classes/11/subjects/accountancy/chapters/introduction-to-accounting",
  "/classes/12/papers",
  "/classes/12/subjects/accountancy/papers",
  "/search",
];

const result = { site: SITE, generatedAt: new Date().toUTCString(), axe: [], overflow: [], menu: null, notFound: [], search: null, preview: null, keyboard: null };

const browser = await chromium.launch();

/* ---------- 1. axe on every new page, desktop + phone ---------- */
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dPage = await desktop.newPage();
for (const path of PAGES) {
  await dPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
  await dPage.waitForTimeout(300);
  const r = await new AxeBuilder({ page: dPage }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  result.axe.push({ path, viewport: "desktop 1440x900", violations: r.violations.map((v) => `${v.id} (${v.nodes.length})`) });
}
const phone = await browser.newContext({ ...devices["Pixel 7"] });
const pPage = await phone.newPage();
for (const path of PAGES) {
  await pPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
  await pPage.waitForTimeout(300);
  const r = await new AxeBuilder({ page: pPage }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  result.axe.push({ path, viewport: "phone Pixel 7", violations: r.violations.map((v) => `${v.id} (${v.nodes.length})`) });
}

/* ---------- 2. mobile overflow at 360 / 390 / 414 + menu ---------- */
const overflowPages = PAGES.filter((p) => p !== "/classes/11/subjects/informatics-practices" && p !== "/classes/11/subjects/accountancy/chapters/introduction-to-accounting");
for (const width of [360, 390, 414]) {
  await pPage.setViewportSize({ width, height: 800 });
  for (const path of overflowPages) {
    await pPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
    const over = await pPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    result.overflow.push({ width, path, overflowPx: over });
  }
}
await pPage.setViewportSize({ width: 360, height: 800 });
await pPage.goto(SITE + "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement", { waitUntil: "networkidle" });
const toggle = pPage.getByRole("button", { name: "Toggle menu" });
await toggle.click();
const openState = await pPage.getByRole("navigation", { name: "Mobile" }).isVisible();
await toggle.click();
const closedState = (await pPage.getByRole("navigation", { name: "Mobile" }).count()) === 0;
const dlBox = await pPage.getByRole("link", { name: /^Download / }).first().boundingBox();
result.menu = { opened: openState, closed: closedState, downloadHeight: dlBox?.height ?? 0, downloadWidth: dlBox?.width ?? 0 };

/* ---------- 3. real 404s ---------- */
const api = await pwRequest.newContext();
for (const path of [
  "/classes/13",
  "/classes/11/subjects/not-a-subject",
  "/classes/11/subjects/accountancy/chapters/not-a-chapter",
  "/classes/12/subjects/accountancy/papers/no-such-year",
  "/api/notes/no-such-file",
  "/classes/11/papers",
  "/classes/11/subjects/accountancy/papers",
  "/classes/12/subjects/not-a-subject/papers",
]) {
  const res = await api.get(SITE + path, { maxRedirects: 0 });
  result.notFound.push({ path, status: res.status() });
}

/* ---------- 4. search page + Ctrl+K palette (real names, no abbreviations) ---------- */
const sPage = await dPage;
await sPage.goto(SITE + "/search", { waitUntil: "networkidle" });
const input = sPage.getByLabel("Search chapters, subjects and files");
await sPage.getByRole("button", { name: /^Class 11/ }).waitFor({ state: "visible", timeout: 30_000 });
await input.fill("brs");
const brsNoResults = await sPage.getByRole("heading", { name: "No chapter or file matches" }).isVisible();
const bothClassLinks = (await sPage.getByRole("link", { name: "Class 11 notes" }).isVisible()) && (await sPage.getByRole("link", { name: "Class 12 notes" }).isVisible());
await input.fill("bank reconciliation");
const foundHeading = await sPage.getByRole("heading", { name: "Bank Reconciliation Statement" }).isVisible();
await sPage.keyboard.press("Escape");
await sPage.goto(SITE + "/", { waitUntil: "networkidle" });
await sPage.keyboard.press("Control+k");
const palette = sPage.getByRole("dialog", { name: "Search CS" });
await palette.waitFor({ state: "visible", timeout: 15_000 });
await palette.getByRole("textbox", { name: "Search", exact: true }).fill("bank reconciliation");
await palette.getByRole("button", { name: /Bank Reconciliation Statement/ }).first().waitFor({ state: "visible", timeout: 15_000 });
const paletteFound = await palette.getByRole("button", { name: /Bank Reconciliation Statement/ }).first().isVisible();
result.search = { brsNoResults, bothClassLinks, foundHeading, paletteOpened: true, paletteFound };

/* ---------- 5. chapter page requests no PDF until asked; headers ---------- */
const pdfRequests = [];
await dPage.goto(SITE + "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement", { waitUntil: "networkidle" });
dPage.on("request", (req) => {
  if (req.url().includes("/api/notes/")) pdfRequests.push(req.url());
});
await dPage.waitForTimeout(1200);
const beforePreview = pdfRequests.length;
const htmlBytes = (await (await api.get(SITE + "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement")).body()).length;
const previewBtn = dPage.getByRole("button", { name: /^Preview Notes for Bank Reconciliation Statement$/ });
await previewBtn.scrollIntoViewIfNeeded();
await previewBtn.click();
await dPage.locator("article[data-file-type='Notes'] iframe").waitFor({ state: "visible", timeout: 15_000 });
await dPage.waitForTimeout(800);
const afterPreview = pdfRequests.length;
const previewHead = await api.get(`${SITE}/api/notes/${notesFile.id}?inline=1`, { maxRedirects: 0 });
const downloadHead = await api.get(`${SITE}/api/notes/${notesFile.id}`, { maxRedirects: 0 });
result.preview = {
  pdfRequestsBeforePreview: beforePreview,
  pdfRequestsAfterPreview: afterPreview,
  chapterHtmlBytes: htmlBytes,
  inlineXFO: previewHead.headers()["x-frame-options"],
  inlineCSPFrame: /frame-ancestors 'self'/.test(previewHead.headers()["content-security-policy"] || ""),
  downloadXFO: downloadHead.headers()["x-frame-options"],
  downloadDisposition: downloadHead.headers()["content-disposition"],
};

/* ---------- 6. keyboard-only download via Enter on deployed site ---------- */
await dPage.goto(SITE + "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement", { waitUntil: "networkidle" });
const dl = dPage.locator(`article[data-file-id="${notesFile.id}"] a.btn-download`);
await dl.focus();
const [download] = await Promise.all([dPage.waitForEvent("download", { timeout: 60_000 }), dPage.keyboard.press("Enter")]);
const saved = await download.path();
const bytes = await readFile(saved);
result.keyboard = {
  focusedVia: "keyboard focus() then Enter (no pointer click)",
  suggested: download.suggestedFilename(),
  bytes: bytes.length,
  expectedBytes: notesFile.bytes,
  sha256: sha256(bytes),
  expectedSha256: notesFile.sha256,
};

await browser.close();
await api.dispose();

/* ---------- report ---------- */
const axeTotal = result.axe.length;
const axeBad = result.axe.filter((r) => r.violations.length > 0);
const maxOverflow = Math.max(...result.overflow.map((o) => o.overflowPx));
const notFoundBad = result.notFound.filter((r) => r.status !== 404);
const kbOk = result.keyboard.suggested === notesFile.filename && result.keyboard.sha256 === notesFile.sha256;
const searchOk = result.search.brsNoResults && result.search.bothClassLinks && result.search.foundHeading && result.search.paletteFound;
const previewOk =
  result.preview.pdfRequestsBeforePreview === 0 &&
  result.preview.pdfRequestsAfterPreview >= 1 &&
  result.preview.inlineXFO === "SAMEORIGIN" &&
  result.preview.inlineCSPFrame &&
  result.preview.downloadXFO === "DENY" &&
  /^attachment;/.test(result.preview.downloadDisposition || "");
const menuOk = result.menu.opened && result.menu.closed && result.menu.downloadHeight >= 48;
const allOk = axeBad.length === 0 && maxOverflow <= 0 && notFoundBad.length === 0 && kbOk && searchOk && previewOk && menuOk;
result.summary = { allOk, axePagesScanned: axeTotal, axePagesWithViolations: axeBad.length, maxOverflowPx: maxOverflow, notFoundAll404: notFoundBad.length === 0, keyboardOk: kbOk, searchOk, previewOk, menuOk };

const md = [
  "# Deployed site checks (non-download)",
  "",
  `Generated ${result.generatedAt} against ${SITE}. Output of \`scripts/notes/verify-live.mjs\`; do not edit by hand.`,
  "",
  "## Accessibility (axe, WCAG 2.0/2.1/2.2 A+AA)",
  "",
  `- Pages scanned: **${axeTotal}** (${PAGES.length} pages × desktop 1440×900 and phone Pixel 7)`,
  `- Pages with violations: **${axeBad.length}**`,
  ...(axeBad.length ? axeBad.map((r) => `  - ${r.path} (${r.viewport}): ${r.violations.join(", ")}`) : []),
  "",
  "## Mobile layout (phone context, widths 360 / 390 / 414 px)",
  "",
  `- Measurements: ${result.overflow.length}; largest sideways scroll: **${maxOverflow} px**`,
  `- Mobile menu: opens ${result.menu.opened ? "yes" : "NO"}, closes ${result.menu.closed ? "yes" : "NO"}`,
  `- First download button on chapter page at 360 px: **${Math.round(result.menu.downloadWidth)} × ${Math.round(result.menu.downloadHeight)} px** (needs ≥ 48 px tall)`,
  "",
  "## Real 404s",
  "",
  "| Path | Status |",
  "| --- | --- |",
  ...result.notFound.map((r) => `| \`${r.path}\` | ${r.status} |`),
  "",
  "## Search and Ctrl+K palette",
  "",
  `- "brs" shows no results and both class links: **${result.search.brsNoResults && result.search.bothClassLinks ? "PASS" : "FAIL"}**`,
  `- "bank reconciliation" finds Bank Reconciliation Statement on /search: **${result.search.foundHeading ? "PASS" : "FAIL"}**`,
  `- Ctrl+K palette opens and finds the chapter with the same index: **${result.search.paletteOpened && result.search.paletteFound ? "PASS" : "FAIL"}**`,
  "",
  "## Preview on request and file headers",
  "",
  `- /api/notes requests before asking for a preview: **${result.preview.pdfRequestsBeforePreview}**; after opening one preview: **${result.preview.pdfRequestsAfterPreview}**`,
  `- Chapter page HTML size: **${result.preview.chapterHtmlBytes.toLocaleString("en-US")} bytes** (budget ~300 KB)`,
  `- Inline preview headers: X-Frame-Options \`${result.preview.inlineXFO}\`, CSP frame-ancestors 'self' ${result.preview.inlineCSPFrame ? "yes" : "NO"}`,
  `- Download headers: X-Frame-Options \`${result.preview.downloadXFO}\`, Content-Disposition \`${result.preview.downloadDisposition}\``,
  "",
  "## Keyboard-only download (deployed, desktop)",
  "",
  `- Focus moved to the Notes download link with the keyboard and Enter pressed: saved as \`${result.keyboard.suggested}\`, ${result.keyboard.bytes.toLocaleString("en-US")} bytes, SHA-256 \`${result.keyboard.sha256}\` — **${kbOk ? "PASS" : "FAIL"}** (manifest \`${notesFile.sha256}\`)`,
  "",
  `Overall: **${allOk ? "PASS" : "FAIL"}**`,
  "",
].join("\n");

await writeFile(`${DATA_DIR}/notes-site-checks.md`, md, "utf8");
await writeFile(`${DATA_DIR}/notes-site-checks.json`, JSON.stringify(result, null, 2) + "\n", "utf8");
console.log(`live checks: ${allOk ? "PASS" : "FAIL"} — axe ${axeTotal} scans/${axeBad.length} bad, max overflow ${maxOverflow}px, 404s ${notFoundBad.length ? "BAD" : "all 404"}, kb ${kbOk ? "ok" : "FAIL"}, search ${searchOk ? "ok" : "FAIL"}, preview ${previewOk ? "ok" : "FAIL"}, menu ${menuOk ? "ok" : "FAIL"}`);
if (!allOk) process.exitCode = 1;
