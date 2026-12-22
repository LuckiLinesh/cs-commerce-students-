// Fetch-back over EVERY served file on the DEPLOYED site, through the real download
// route (/api/notes/<fileId>): compare served bytes SHA-256 and page count against the
// file on the laptop, and the filename in Content-Disposition against the real name.
// Run: node scripts/notes/verify-fetchback.mjs
// Optional env: NOTES_SITE_URL, NOTES_FETCHBACK_CONCURRENCY (default 6)
// Output: data/notes-fetchback-proof.json, data/notes-fetchback-proof.md

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import { collectManifestFiles } from "./manifest-files.mjs";
import { DATA_DIR, MANIFEST_PATH, NOTES_SOURCE } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const CONCURRENCY = Number(process.env.NOTES_FETCHBACK_CONCURRENCY || 6);
const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sourceRoot = process.env.NOTES_SOURCE || manifest.source || NOTES_SOURCE;
const files = collectManifestFiles(manifest);
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

globalThis.DOMMatrix = globalThis.DOMMatrix || DOMMatrix;
globalThis.ImageData = globalThis.ImageData || ImageData;
globalThis.Path2D = globalThis.Path2D || Path2D;
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const fonts = path.resolve("node_modules/pdfjs-dist/standard_fonts").replace(/\\/g, "/") + "/";

async function pdfPageCount(buf) {
  const task = pdfjs.getDocument({ data: new Uint8Array(buf), useWorkerFetch: false, isEvalSupported: false, disableFontFace: true, standardFontDataUrl: fonts, verbosity: 0 });
  try {
    const doc = await task.promise;
    const pages = doc.numPages;
    await task.destroy();
    return pages;
  } catch (e) {
    return -1;
  }
}

function parseDisposition(header) {
  const value = header || "";
  const star = /filename\*=UTF-8''([^;]+)/i.exec(value);
  const plain = /filename="([^"]*)"/i.exec(value);
  const starName = star ? decodeURIComponent(star[1].replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)) : null;
  return { header: value, plain: plain ? plain[1] : null, star: starName, name: starName || (plain ? plain[1] : null) };
}

async function fetchOne(file) {
  const url = `${SITE}/api/notes/${encodeURIComponent(file.id)}`;
  let last = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { cache: "no-store", redirect: "follow" });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        last = new Error(`HTTP ${res.status}: ${text.slice(0, 160)}`);
        if (res.status === 429 || res.status >= 500) {
          await new Promise((r) => setTimeout(r, 800 * attempt));
          continue;
        }
        return { ...file, url, status: res.status, error: last.message, match: false };
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const fetchedSha = sha256(buf);
      const disp = parseDisposition(res.headers.get("content-disposition"));
      const source = await readFile(path.join(sourceRoot, file.sourcePath));
      const sourceSha = sha256(source);
      const pages = await pdfPageCount(buf);
      const cbDisp = /^attachment;/.test(disp.header);
      const contentType = res.headers.get("content-type") || "";
      const checks = {
        bytes: buf.length === file.bytes,
        sha256: fetchedSha === file.sha256,
        sourceSha256: sourceSha === file.sha256 && sourceSha === fetchedSha,
        pages: pages === file.pages,
        filenameDisposition: disp.name === file.filename && cbDisp,
        filenameSource: path.basename(file.sourcePath) === file.filename,
        contentType: contentType.startsWith("application/pdf"),
      };
      const match = Object.values(checks).every(Boolean);
      return {
        id: file.id,
        kind: file.kind,
        cls: file.cls,
        subject: file.subject,
        chapter: file.kind === "paper" ? `PYQs ${file.year}` : file.chapterName,
        group: file.group,
        filename: file.filename,
        bytes: buf.length,
        expectedBytes: file.bytes,
        sha256: fetchedSha,
        expectedSha256: file.sha256,
        sourceSha256: sourceSha,
        pages,
        expectedPages: file.pages,
        dispositionName: disp.name,
        dispositionHeader: disp.header,
        contentType,
        status: res.status,
        checks,
        match,
      };
    } catch (error) {
      last = error;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  return { ...file, url, status: 0, error: String(last), match: false };
}

let cursor = 0;
let done = 0;
const records = [];
const mismatches = [];
const t0 = Date.now();
async function worker() {
  for (;;) {
    const i = cursor++;
    if (i >= files.length) return;
    const file = files[i];
    const rec = await fetchOne(file);
    records.push(rec);
    done++;
    if (!rec.match) mismatches.push(rec);
    if (done % 50 === 0 || done === files.length) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`${done}/${files.length} checked, ${mismatches.length} mismatches, ${elapsed}s`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

const matched = records.filter((r) => r.match);
const byGroup = { library: { files: 0, matched: 0, bytes: 0 }, papers: { files: 0, matched: 0, bytes: 0 } };
let totalBytes = 0;
for (const r of records) {
  const g = r.kind === "paper" ? "papers" : "library";
  byGroup[g].files++;
  if (r.match) byGroup[g].matched++;
  byGroup[g].bytes += r.bytes || 0;
  totalBytes += r.bytes || 0;
}
const totalExpectedBytes = files.reduce((n, f) => n + f.bytes, 0);
const now = new Date().toUTCString();
const fN = (n) => n.toLocaleString("en-US");
const allOk = matched.length === files.length && mismatches.length === 0 && totalBytes === totalExpectedBytes;

const md = [
  "# Fetch-back proof: every served file through the real download route",
  "",
  `Generated ${now} against ${SITE} via \`GET /api/notes/<fileId>\` (no cookies, same route a student's Download button uses).`,
  "",
  `- Served files checked: **${records.length}** (manifest totals.files = ${manifest.totals.files})`,
  `- SHA-256 matched against the manifest and the laptop source file: **${matched.length} of ${files.length}**`,
  `- Page count matched the laptop file (pdf.js parse of served bytes): **${records.filter((r) => r.match || r.checks?.pages).length} of ${files.length}**`,
  `- Content-Disposition filename matched the real name: **${records.filter((r) => r.match || r.checks?.filenameDisposition).length} of ${files.length}**`,
  `- Bytes served: **${fN(totalBytes)}** (expected ${fN(totalExpectedBytes)}).`,
  `- Totals: **matched ${matched.length} of ${files.length}, ${mismatches.length} mismatches**.`,
  `- Groups: library notes ${byGroup.library.matched}/${byGroup.library.files} (${fN(byGroup.library.bytes)} bytes); papers ${byGroup.papers.matched}/${byGroup.papers.files} (${fN(byGroup.papers.bytes)} bytes).`,
  `- Elapsed: ${((Date.now() - t0) / 1000).toFixed(0)} s at concurrency ${CONCURRENCY}.`,
  "",
  mismatches.length ? "## Mismatches" : "## Mismatches",
  "",
  ...(mismatches.length
    ? mismatches.map((m) => `- ${m.id} (${m.filename}): status ${m.status ?? "?"} ${m.error || JSON.stringify(m.checks)}`)
    : ["None. 0 mismatches."]),
  "",
].join("\n");

await writeFile(path.join(DATA_DIR, "notes-fetchback-proof.json"), JSON.stringify({ site: SITE, generatedAt: now, totals: { files: files.length, matched: matched.length, mismatches: mismatches.length, totalBytes, totalExpectedBytes, byGroup }, records }, null, 2) + "\n", "utf8");
await writeFile(path.join(DATA_DIR, "notes-fetchback-proof.md"), md, "utf8");
console.log(`\n${allOk ? "PASS" : "FAIL"}: matched ${matched.length} of ${files.length}, ${mismatches.length} mismatches, ${fN(totalBytes)} bytes`);
if (!allOk) process.exitCode = 1;
