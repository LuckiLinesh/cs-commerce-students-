// Proof run against the DEPLOYED site: signed out, on a phone viewport, one real
// download per class–subject library (12 libraries) through the real UI. For each:
// saved filename = real filename, bytes + SHA-256 = manifest = source file,
// page count = manifest, and rendered cover + last page match the source PDF.
// Also measures a slow-3G first load and tap-to-download on one chapter page.
//
// Run: node scripts/notes/verify-site.mjs
// Env: NOTES_SITE_URL (default https://cs-commerce-students.vercel.app)
//      NOTES_SOURCE (optional, defaults to manifest.source)
// Output: data/notes-site-proof.md, data/notes-site-proof.json

import { createHash } from "node:crypto";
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
  const task = pdfjs.getDocument({
    data: new Uint8Array(buf),
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl: fonts,
    verbosity: 0,
  });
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

function targets() {
  const list = [];
  for (const cls of ["11", "12"]) {
    for (const subject of manifest.classes[cls].subjects) {
      const chapter = subject.chapters.find((c) => c.files.length > 0);
      if (!chapter) continue;
      const file = chapter.files.find((f) => f.type === "Notes") || chapter.files[0];
      list.push({ cls, subject, chapter, file });
    }
  }
  return list;
}

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices["Pixel 7"] });
const page = await context.newPage();

// Signed-out proof: a fresh phone context has no cookies/session and /dashboard redirects to login.
const cookiesAtStart = await context.cookies();
const dash = await context.request.get(`${SITE}/dashboard`, { maxRedirects: 0 });
const signedOut = {
  cookies: cookiesAtStart.length,
  dashboardStatus: dash.status(),
  dashboardLocation: dash.headers()["location"] || "",
};

const rows = [];
for (const { cls, subject, chapter, file } of targets()) {
  const pageUrl = `${SITE}/classes/${cls}/subjects/${subject.slug}/chapters/${chapter.slug}`;
  await page.goto(pageUrl, { waitUntil: "networkidle", timeout: 120_000 });
  const article = page.locator(`article[data-file-id="${file.id}"]`);
  const link = article.locator("a.btn-download");
  await link.scrollIntoViewIfNeeded();
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), link.click()]);
  const suggested = download.suggestedFilename();
  const savedPath = path.join(outDir, `${cls}-${subject.slug}-${path.basename(file.storagePath)}`);
  await download.saveAs(savedPath);
  const downloaded = await readFile(savedPath);
  const source = await readFile(path.join(sourceRoot, file.sourcePath));

  const dlInfo = await inspectPdf(downloaded);
  const srcInfo = await inspectPdf(source);
  const row = {
    cls,
    subject: subject.name,
    chapter: chapter.name,
    id: file.id,
    type: file.type,
    filename: file.filename,
    suggested,
    url: download.url(),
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
  row.ok =
    suggested === file.filename &&
    row.bytes === file.bytes &&
    row.sha256 === file.sha256 &&
    row.sourceSha256 === file.sha256 &&
    row.pages === file.pages &&
    row.coverMatch &&
    row.lastMatch;
  rows.push(row);
  console.log(`${row.ok ? "OK  " : "FAIL"} class ${cls} ${subject.name}: ${suggested} (${row.bytes} bytes, ${row.pages} pages)`);
}

/* ---------- slow-3G measurement ---------- */
const slowCtx = await browser.newContext({ ...devices["Pixel 7"] });
const slowPage = await slowCtx.newPage();
const cdp = await slowCtx.newCDPSession(slowPage);
await cdp.send("Network.enable");
// Slow 3G profile: 400 kbps down / 400 kbps up, 2000 ms RTT.
await cdp.send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 2000,
  downloadThroughput: Math.round((400 * 1024) / 8),
  uploadThroughput: Math.round((400 * 1024) / 8),
  connectionType: "cellular3g",
});
const slowTarget = targets().find((t) => t.cls === "11" && t.subject.slug === "information-technology");
const slowUrl = `${SITE}/classes/11/subjects/${slowTarget.subject.slug}/chapters/${slowTarget.chapter.slug}`;
const t0 = Date.now();
await slowPage.goto(slowUrl, { waitUntil: "load", timeout: 240_000 });
const loadMs = Date.now() - t0;
await slowPage.getByRole("heading", { level: 1, name: slowTarget.chapter.name }).waitFor({ state: "visible", timeout: 60_000 });
const headingMs = Date.now() - t0;
const perf = await slowPage.evaluate(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const res = performance.getEntriesByType("resource");
  const transfer = res.reduce((n, r) => n + (r.transferSize || 0), 0);
  return {
    domContentLoaded: Math.round(nav?.domContentLoadedEventEnd || 0),
    load: Math.round(nav?.loadEventEnd || 0),
    resources: res.length,
    transferBytes: transfer,
    htmlTransfer: nav?.transferSize || 0,
  };
});
// Tap-to-download the file already located on that chapter page, still on slow 3G.
const slowArticle = slowPage.locator(`article[data-file-id="${slowTarget.file.id}"]`);
await slowArticle.scrollIntoViewIfNeeded();
const tapStart = Date.now();
const [slowDownload] = await Promise.all([
  slowPage.waitForEvent("download", { timeout: 240_000 }),
  slowArticle.locator("a.btn-download").click(),
]);
const slowPath = await slowDownload.path();
const tapToFileMs = Date.now() - tapStart;
const slowBytes = (await readFile(slowPath)).length;
// Chrome fulfils <a download> requests in the browser process, outside the page's
// CDP network emulation, so the tap above finishes at full host speed. To get a
// true slow-3G transfer number for the same download URL, fetch the exact URL
// from inside the throttled page and time it to the last byte.
const fetchStart = Date.now();
const viaSlowNetwork = await slowPage.evaluate(async (id) => {
  const res = await fetch(`/api/notes/${id}`);
  const buf = await res.arrayBuffer();
  return { status: res.status, bytes: buf.byteLength };
}, slowTarget.file.id);
const slowFetchMs = Date.now() - fetchStart;
const slow = {
  url: slowUrl,
  profile: "400 kbps down / 400 kbps up / 2000 ms RTT",
  loadMs,
  headingMs,
  ...perf,
  file: slowTarget.file.filename,
  fileBytes: slowBytes,
  tapToDownloadMs: tapToFileMs,
  slowFetchMs,
  slowFetchStatus: viaSlowNetwork.status,
  slowFetchBytes: viaSlowNetwork.bytes,
};

await browser.close();

/* ---------- report ---------- */
const allOk = rows.length === 12 && rows.every((r) => r.ok) && slowBytes === slowTarget.file.bytes;
const now = new Date().toUTCString();
const md = [
  "# Deployed site proof",
  "",
  `Generated ${now} against ${SITE} from a fresh, signed-out Pixel 7 phone context (Chromium).`,
  "",
  "## Signed-out check",
  "",
  `- Cookies in the fresh phone context before any download: **${signedOut.cookies}**`,
  `- \`GET /dashboard\` without signing in: HTTP **${signedOut.dashboardStatus}** → \`${signedOut.dashboardLocation}\``,
  "- No login was performed; every download below was a tap on the public Download button.",
  "",
  "## One real download per class–subject library (12)",
  "",
  "| # | Class | Subject | File downloaded (saved name) | Bytes | SHA-256 (downloaded = source = manifest) | Pages | Cover | Last page | Result |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map(
    (r, i) =>
      `| ${i + 1} | ${r.cls} | ${r.subject} | ${r.filename} | ${r.bytes.toLocaleString("en-US")} | \`${r.sha256}\` | ${r.pages} / ${r.expectedPages} | ${r.coverMatch ? "match" : "DIFF"} | ${r.lastMatch ? "match" : "DIFF"} | ${r.ok ? "PASS" : "FAIL"} |`,
  ),
  "",
  "Notes: SHA-256 is of the file the browser saved (real filename kept). `sourceSha256` and the cover/last-page render hashes are compared against the untouched source PDF on disk; the per-row render hashes are in `data/notes-site-proof.json`.",
  "",
  "## Slow 3G numbers (chapter page, phone, signed out)",
  "",
  `- URL: ${slow.url}`,
  `- Profile: ${slow.profile}`,
  `- First load to \`load\` event: **${(loadMs / 1000).toFixed(1)} s** (heading visible at ${(headingMs / 1000).toFixed(1)} s; DOMContentLoaded ${(perf.domContentLoaded / 1000).toFixed(1)} s)`,
  `- Requests: ${perf.resources}; transferred: ${perf.transferBytes.toLocaleString("en-US")} bytes (HTML document ${perf.htmlTransfer.toLocaleString("en-US")} bytes)`,
  `- Tap to download complete (real browser download, unthrottled by Chrome's download manager): **${(tapToFileMs / 1000).toFixed(1)} s** for ${slow.file} (${slowBytes.toLocaleString("en-US")} bytes)`,
  `- Same download URL fetched inside the throttled page (true slow-3G transfer to the last byte): **${(slow.slowFetchMs / 1000).toFixed(1)} s** for ${slow.slowFetchBytes.toLocaleString("en-US")} bytes (HTTP ${slow.slowFetchStatus})`,
  `- Tap-to-download copy byte size: ${slowBytes.toLocaleString("en-US")} bytes (expected ${slowTarget.file.bytes.toLocaleString("en-US")})`,
  "",
  `Result: **${rows.filter((r) => r.ok).length} / 12 downloads PASS**; slow-3G measurement ${slowBytes === slowTarget.file.bytes ? "completed" : "did not complete"}.`,
  "",
].join("\n");

await writeFile(path.join(DATA_DIR, "notes-site-proof.md"), md, "utf8");
await writeFile(path.join(DATA_DIR, "notes-site-proof.json"), JSON.stringify({ site: SITE, generatedAt: now, signedOut, rows, slow, allOk }, null, 2) + "\n", "utf8");
console.log(`\nWrote data/notes-site-proof.md — ${rows.filter((r) => r.ok).length}/12 PASS, slow load ${(slow.loadMs / 1000).toFixed(1)}s, tap-to-download ${(slow.tapToDownloadMs / 1000).toFixed(1)}s`);
if (!allOk) process.exitCode = 1;
