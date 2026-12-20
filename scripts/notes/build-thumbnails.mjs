// Render page 1 of every published PDF to a small JPEG thumbnail and upload it to
// the public bucket under derived keys: notes/thumbs/<fileId>.jpg.
// Thumbnails are previews only — the PDFs themselves are never changed. These
// derived objects are NOT part of the 980-PDF integrity proof.
//
// Run: node --env-file=.env.test.local scripts/notes/build-thumbnails.mjs
// Flags: --skip-render, --skip-upload
// Output: data/notes-thumb-dims.json  { "<fileId>": { "w": 360, "h": 510 } }

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import { DATA_DIR, MANIFEST_PATH } from "./lib.mjs";
import { collectManifestFiles } from "./manifest-files.mjs";

const WIDTH = 360;
const QUALITY = 80;
const THUMB_DIR = path.join(DATA_DIR, ".notes-thumbs");
const DIMS_PATH = path.join(DATA_DIR, "notes-thumb-dims.json");
const BUCKET = "notes";

const args = new Set(process.argv.slice(2));
const skipRender = args.has("--skip-render");
const skipUpload = args.has("--skip-upload");

globalThis.DOMMatrix = globalThis.DOMMatrix || DOMMatrix;
globalThis.ImageData = globalThis.ImageData || ImageData;
globalThis.Path2D = globalThis.Path2D || Path2D;
const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const fonts = path.resolve("node_modules/pdfjs-dist/standard_fonts").replace(/\\/g, "/") + "/";

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sourceRoot = process.env.NOTES_SOURCE || manifest.source;
const files = collectManifestFiles(manifest);
await mkdir(THUMB_DIR, { recursive: true });

/* ---------------- render ---------------- */
if (!skipRender) {
  let dims = {};
  try {
    dims = JSON.parse(await readFile(DIMS_PATH, "utf8"));
  } catch {
    dims = {};
  }
  let cursor = 0;
  let done = 0;
  let failed = 0;
  const startedAt = Date.now();

  async function renderOne(file) {
    const buf = await readFile(path.join(sourceRoot, file.sourcePath));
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
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: WIDTH / base.width });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const jpg = canvas.toBuffer("image/jpeg", QUALITY);
      await writeFile(path.join(THUMB_DIR, `${file.id}.jpg`), jpg);
      return { w: canvas.width, h: canvas.height, bytes: jpg.length };
    } finally {
      await task.destroy().catch(() => {});
    }
  }

  async function worker() {
    for (;;) {
      const index = cursor++;
      if (index >= files.length) return;
      const file = files[index];
      try {
        dims[file.id] = await renderOne(file);
      } catch (error) {
        failed += 1;
        console.error(`FAILED ${file.id}: ${error?.message || error}`);
      }
      done += 1;
      if (done % 50 === 0 || done === files.length) {
        const elapsed = Math.round((Date.now() - startedAt) / 1000);
        console.log(`  rendered ${done}/${files.length} (failed ${failed}, ${elapsed}s)`);
      }
    }
  }

  console.log(`Rendering page-1 thumbnails (${WIDTH}px wide JPEG) for ${files.length} PDFs…`);
  await Promise.all(Array.from({ length: 4 }, worker));
  const sorted = Object.fromEntries(Object.keys(dims).sort().map((k) => [k, dims[k]]));
  await writeFile(DIMS_PATH, JSON.stringify(sorted) + "\n", "utf8");
  console.log(`Rendered. Failed: ${failed}. Dims written: ${DIMS_PATH}`);
  if (failed) process.exitCode = 1;
}

/* ---------------- upload ---------------- */
if (!skipUpload) {
  const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for upload.");
    process.exit(1);
  }
  const auth = { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY };
  const encodeKey = (key) => key.split("/").map(encodeURIComponent).join("/");
  let cursor = 0;
  let done = 0;
  let uploaded = 0;
  let skipped = 0;
  const failures = [];
  async function uploadOne(file) {
    const local = path.join(THUMB_DIR, `${file.id}.jpg`);
    const buffer = await readFile(local);
    const key = `notes/thumbs/${file.id}.jpg`;
    const head = await fetch(`${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${encodeKey(key)}`, { method: "HEAD" });
    if (head.ok && Number(head.headers.get("content-length") || 0) === buffer.length) {
      skipped += 1;
      return;
    }
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeKey(key)}`, {
          method: "POST",
          headers: { ...auth, "Content-Type": "image/jpeg", "Cache-Control": "max-age=31536000", "x-upsert": "true" },
          body: buffer,
        });
        if (res.ok) {
          uploaded += 1;
          return;
        }
        const text = await res.text().catch(() => "");
        if (res.status !== 429 && res.status < 500) throw new Error(`${res.status} ${text}`);
      } catch (error) {
        if (attempt === 4) throw error;
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  async function worker() {
    for (;;) {
      const index = cursor++;
      if (index >= files.length) return;
      const file = files[index];
      try {
        await uploadOne(file);
      } catch (error) {
        failures.push({ id: file.id, error: String(error?.message || error) });
        console.error(`FAILED ${file.id}: ${error?.message || error}`);
      }
      done += 1;
      if (done % 100 === 0 || done === files.length) console.log(`  thumbs ${done}/${files.length} (uploaded ${uploaded}, already there ${skipped}, failed ${failures.length})`);
    }
  }
  console.log(`Uploading thumbnails to ${SUPABASE_URL}/storage/v1/object/${BUCKET}/notes/thumbs/ …`);
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log(`Thumbnails: uploaded ${uploaded}, already there ${skipped}, failed ${failures.length}.`);
  if (failures.length) {
    await writeFile(path.join(DATA_DIR, "notes-thumb-upload-failures.json"), JSON.stringify(failures, null, 2) + "\n");
    process.exitCode = 1;
  }
}
