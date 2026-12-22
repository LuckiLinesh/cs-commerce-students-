// Fetch-back proof on the DEPLOYED site: fresh signed-out Pixel 7 context, 0 cookies.
// 17 files picked by script: one random file from every one of the 15 subject libraries
// (with the required 8 MB Introduction to Accounting - Notes.pdf fixed as the Class 11
// Accountancy pick) plus two random papers. Each is saved through the real Download
// button on its chapter / PYQs page. For each: saved filename, bytes, SHA-256 against
// manifest and the source file on disk, page count, and page 1 + last page rendered
// from the downloaded copy compared against the source. Also slow-3G numbers and the
// wrong-id 404.
//
// Run: node scripts/notes/verify-site.mjs
// Output: data/notes-site-proof.md, data/notes-site-proof.json

import { createHash, randomInt } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium, devices } from "@playwright/test";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import { DATA_DIR, MANIFEST_PATH, NOTES_SOURCE } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sourceRoot = process.env.NOTES_SOURCE || manifest.source || NOTES_SOURCE;
const outDir = path.join(os.tmpdir(), "cs-site-proof-downloads");
await mkdir(outDir, { recursive: true });

globalThis.DOMMatrix = globalThis.DOMMatrix || DOMMatrix;
globalThis.ImageData = globalThis.ImageData || ImageData;
globalThis.Path2D = globalThis.Path2D || Path2D;
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const fonts = path.resolve("node_modules/pdfjs-dist/standard_fonts").replace(/\\/g, "/") + "/";
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

async function inspectPdf(buf) {
  const task = pdfjs.getDocument({ data: new Uint8Array(buf), useWorkerFetch: false, isEvalSupported: false, disableFontFace: true, standardFontDataUrl: fonts, verbosity: 0 });
  try {
    const doc = await task.promise;
    const render = async (n) => {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 360 / base.width });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      return sha256(canvas.toBuffer("image/jpeg", 80));
    };
    return { pages: doc.numPages, cover: await render(1), last: await render(doc.numPages) };
  } finally {
    await task.destroy().catch(() => {});
  }
}

// Build the 17 targets.
const RNG_SEED = process.env.NOTES_PROOF_SEED || new Date().toISOString();
let seed = createHash("sha256").update(RNG_SEED).digest().readUInt32BE(0);
const rand = (n) => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed % n;
};
const pick = (arr) => arr[rand(arr.length)];
const files = [];
for (const cls of ["11", "12"]) {
  for (const subject of manifest.classes[cls].subjects) {
    const all = [];
    for (const chapter of subject.chapters) for (const file of chapter.files) all.push({ cls, subject, chapter, file });
    let target;
    if (cls === "11" && subject.slug === "accountancy") {
      target = all.find((t) => t.chapter.slug === "introduction-to-accounting" && t.file.type === "Notes" && t.file.filename === "Introduction to Accounting - Notes.pdf");
    }
    if (!target) target = pick(all);
    files.push({ kind: "library", ...target });
  }
}
const allPapers = [];
for (const subject of manifest.papers.subjects) {
  for (const y of subject.years) for (const file of y.files) allPapers.push({ kind: "paper", cls: "12", subject, year: y.year, file });
}
const paperA = pick(allPapers);
let paperB = pick(allPapers);
while (paperB.file.id === paperA.file.id) paperB = pick(allPapers);
files.push(paperA, paperB);

const big = files.find((t) => t.file.filename === "Introduction to Accounting - Notes.pdf");
if (!big || big.file.bytes !== 8161277) throw new Error("Required large file not present in targets");

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices["Pixel 7"] });
const page = await context.newPage();

const cookiesAtStart = await context.cookies();
const dash = await context.request.get(`${SITE}/dashboard`, { maxRedirects: 0 });
const signedOut = { cookies: cookiesAtStart.length, dashboardStatus: dash.status(), dashboardLocation: dash.headers()["location"] || "" };
const wrongId = await context.request.get(`${SITE}/api/notes/not-a-real-file-id`, { failOnStatusCode: false });
const wrongIdBody = (await wrongId.text()).trim();
const wrongIdCheck = { status: wrongId.status(), body: wrongIdBody, contentType: wrongId.headers()["content-type"] || "", ok: wrongId.status() === 404 && wrongIdBody === "The file could not be found." };

const rows = [];
for (const t of files) {
  const { cls, subject, file } = t;
  const isPaper = t.kind === "paper";
  const pageUrl = isPaper ? `${SITE}/classes/12/subjects/${subject.slug}/papers` : `${SITE}/classes/${cls}/subjects/${subject.slug}/chapters/${t.chapter.slug}`;
  await page.goto(pageUrl, { waitUntil: "networkidle", timeout: 120_000 });
  const link = page.locator(`a.btn-download[href="/api/notes/${file.id}"]`);
  await link.scrollIntoViewIfNeeded();
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), link.click()]);
  const suggested = download.suggestedFilename();
  const savedPath = path.join(outDir, `${cls}-${subject.slug}-${file.id}.pdf`);
  await download.saveAs(savedPath);
  const downloaded = await readFile(savedPath);
  const source = await readFile(path.join(sourceRoot, file.sourcePath));
  const dlInfo = await inspectPdf(downloaded);
  const srcInfo = await inspectPdf(source);
  const row = {
    kind: t.kind,
    cls,
    subject: subject.name,
    chapter: isPaper ? `PYQs ${t.year}` : t.chapter.name,
    id: file.id,
    type: file.type,
    filename: file.filename,
    suggested,
    pageUrl,
    bytes: downloaded.length,
    expectedBytes: file.bytes,
    sha256: sha256(downloaded),
    expectedSha256: file.sha256,
    sourceSha256: sha256(source),
    pages: dlInfo.pages,
    expectedPages: file.pages,
    coverMatch: dlInfo.cover === srcInfo.cover,
    lastMatch: dlInfo.last === srcInfo.last,
    coverSha: dlInfo.cover,
    lastSha: dlInfo.last,
  };
  row.ok = suggested === file.filename && row.bytes === file.bytes && row.sha256 === file.sha256 && row.sourceSha256 === file.sha256 && row.pages === file.pages && row.coverMatch && row.lastMatch;
  rows.push(row);
  console.log(`${row.ok ? "OK  " : "FAIL"} ${t.kind} ${cls} ${subject.name}: ${suggested} (${row.bytes} bytes, ${row.pages} pages)`);
}

/* ---------- slow-3G measurement (chapter page) ---------- */
const slowCtx = await browser.newContext({ ...devices["Pixel 7"] });
const slowPage = await slowCtx.newPage();
const cdp = await slowCtx.newCDPSession(slowPage);
await cdp.send("Network.enable");
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 2000, downloadThroughput: Math.round((400 * 1024) / 8), uploadThroughput: Math.round((400 * 1024) / 8), connectionType: "cellular3g" });
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const slowTarget = files.find((t) => t.kind === "library" && t.cls === "11" && t.subject.slug === "accountancy" && t.chapter.slug === "bank-reconciliation-statement");
const slowChapter = slowTarget ? slowTarget : files.find((t) => t.kind === "library" && t.cls === "11" && t.subject.slug === "accountancy");
const slowUrl = `${SITE}/classes/11/subjects/accountancy/chapters/${slowChapter.chapter.slug}`;
const slowFile = slowChapter.chapter.files.find((f) => f.type === "Notes") || slowChapter.file;
const t0 = Date.now();
await slowPage.goto(slowUrl, { waitUntil: "load", timeout: 240_000 });
const loadMs = Date.now() - t0;
await slowPage.getByRole("heading", { level: 1, name: slowChapter.chapter.name }).waitFor({ state: "visible", timeout: 60_000 });
const headingMs = Date.now() - t0;
const slowPerf = await slowPage.evaluate(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const res = performance.getEntriesByType("resource").map((r) => ({ name: r.name, initiatorType: r.initiatorType, transferSize: r.transferSize || 0 }));
  return {
    domContentLoaded: Math.round(nav?.domContentLoadedEventEnd || 0),
    load: Math.round(nav?.loadEventEnd || 0),
    resources: res.length,
    transferBytes: res.reduce((n, r) => n + r.transferSize, 0),
    htmlTransfer: nav?.transferSize || 0,
    jsBytes: res.filter((r) => r.name.endsWith(".js")).reduce((n, r) => n + r.transferSize, 0),
    imageBytes: res.filter((r) => r.initiatorType === "img").reduce((n, r) => n + r.transferSize, 0),
    pdfRequests: res.filter((r) => /\/api\/notes\//.test(r.name)).length,
  };
});
const slowLink = slowPage.locator(`a.btn-download[href="/api/notes/${slowFile.id}"]`);
await slowLink.scrollIntoViewIfNeeded();
const tapStart = Date.now();
const [slowDownload] = await Promise.all([slowPage.waitForEvent("download", { timeout: 240_000 }), slowLink.click()]);
const slowPath = await slowDownload.path();
const tapToFileMs = Date.now() - tapStart;
const slowBytes = (await readFile(slowPath)).length;
const fetchStart = Date.now();
const viaSlowNetwork = await slowPage.evaluate(async (id) => {
  const res = await fetch(`/api/notes/${id}`);
  const buf = await res.arrayBuffer();
  return { status: res.status, bytes: buf.byteLength };
}, slowFile.id);
const slowFetchMs = Date.now() - fetchStart;
const slow = {
  url: slowUrl,
  profile: "400 kbps down / 400 kbps up / 2000 ms RTT + 4x CPU throttle",
  loadMs,
  headingMs,
  ...slowPerf,
  file: slowFile.filename,
  fileBytes: slowBytes,
  expectedFileBytes: slowFile.bytes,
  tapToDownloadMs: tapToFileMs,
  slowFetchMs,
  slowFetchStatus: viaSlowNetwork.status,
  slowFetchBytes: viaSlowNetwork.bytes,
};
await browser.close();

const libraryRows = rows.filter((r) => r.kind === "library");
const paperRows = rows.filter((r) => r.kind === "paper");
const allOk = rows.length === 17 && libraryRows.length === 15 && paperRows.length === 2 && rows.every((r) => r.ok) && slowBytes === slowFile.bytes && wrongIdCheck.ok && signedOut.cookies === 0 && signedOut.dashboardStatus === 307;
const now = new Date().toUTCString();
const f = (n) => n.toLocaleString("en-US");
const md = [
  "# Deployed site proof",
  "",
  `Generated ${now} against ${SITE} from a fresh, signed-out Pixel 7 phone context (Chromium).`,
  "",
  "## Signed-out check",
  "",
  `- Cookies in the fresh phone context before any download: **${signedOut.cookies}**`,
  `- \`GET /dashboard\` without signing in: HTTP **${signedOut.dashboardStatus}** -> \`${signedOut.dashboardLocation}\``,
  "- No login was performed; every download below was a tap on the public Download button on the chapter / PYQs page.",
  `- Wrong file id (\`GET /api/notes/not-a-real-file-id\`): HTTP **${wrongIdCheck.status}**, body: \`${wrongIdCheck.body}\``,
  "",
  "## Files downloaded (17: one random file per subject library x 15, plus 2 papers)",
  "",
  "| # | Kind | Class | Subject / chapter | File downloaded (saved name) | Bytes | SHA-256 (downloaded = source = manifest) | Pages | Page 1 vs source | Last page vs source | Result |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map((r, i) => `| ${i + 1} | ${r.kind === "library" ? "Library" : "Paper"} | ${r.cls} | ${r.subject}${r.kind === "library" ? ` / ${r.chapter}` : ""} | ${r.filename} | ${f(r.bytes)} | \`${r.sha256}\` | ${r.pages} / ${r.expectedPages} | ${r.coverMatch ? "match" : "DIFF"} | ${r.lastMatch ? "match" : "DIFF"} | ${r.ok ? "PASS" : "FAIL"} |`),
  "",
  `Required 8 MB file: **${big.filename}** — ${f(big.bytes)} bytes (${f(big.expectedBytes)} expected), ${big.pages} pages, ${big.ok ? "PASS" : "FAIL"}.`,
  "",
  "## Slow 3G numbers (chapter page, phone, signed out)",
  "",
  `- URL: ${slow.url}`,
  `- Profile: ${slow.profile}`,
  `- First load to \`load\` event: **${(slow.loadMs / 1000).toFixed(1)} s** (heading visible at ${(slow.headingMs / 1000).toFixed(1)} s; DOMContentLoaded ${(slow.domContentLoaded / 1000).toFixed(1)} s)`,
  `- Requests: ${slow.resources}; transferred: ${f(slow.transferBytes)} bytes (HTML ${f(slow.htmlTransfer)} bytes, JS ${f(slow.jsBytes)} bytes, images ${f(slow.imageBytes)} bytes, PDF requests on load ${slow.pdfRequests})`,
  `- Tap to download complete (real browser download): **${(slow.tapToDownloadMs / 1000).toFixed(1)} s** for ${slow.file} (${f(slowBytes)} bytes)`,
  `- Same download URL fetched inside the throttled page (true slow-3G transfer to the last byte): **${(slow.slowFetchMs / 1000).toFixed(1)} s** for ${f(slow.slowFetchBytes)} bytes (HTTP ${slow.slowFetchStatus})`,
  "",
  `Result: **${rows.filter((r) => r.ok).length} / ${rows.length} downloads PASS** (${libraryRows.filter((r) => r.ok).length}/15 libraries, ${paperRows.filter((r) => r.ok).length}/2 papers); wrong id ${wrongIdCheck.ok ? "404 PASS" : "FAIL"}; slow-3G measurement ${slowBytes === slowFile.bytes ? "completed" : "did not complete"}.`,
  "",
].join("\n");

await writeFile(path.join(DATA_DIR, "notes-site-proof.md"), md, "utf8");
await writeFile(path.join(DATA_DIR, "notes-site-proof.json"), JSON.stringify({ site: SITE, generatedAt: now, seed: RNG_SEED, signedOut, wrongIdCheck, rows, slow, allOk }, null, 2) + "\n", "utf8");
console.log(`\nWrote data/notes-site-proof.md — ${rows.filter((r) => r.ok).length}/${rows.length} PASS, slow load ${(slow.loadMs / 1000).toFixed(1)}s, tap-to-download ${(slow.tapToDownloadMs / 1000).toFixed(1)}s`);
if (!allOk) process.exitCode = 1;
