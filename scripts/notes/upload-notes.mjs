// Upload every published PDF from the source tree to the public-read Supabase Storage
// bucket, byte-for-byte unchanged. Guard: the local file's SHA-256 must equal the
// manifest before a byte is sent. Nothing is re-saved, compressed or renamed on the
// way up: the body is the exact file buffer and the object key is manifest.storagePath.
//
// Run: node --env-file=.env.test.local scripts/notes/upload-notes.mjs
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (never printed), optional NOTES_SOURCE.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { MANIFEST_PATH, DATA_DIR, NOTES_SOURCE } from "./lib.mjs";
import { collectManifestFiles, summariseManifestFiles } from "./manifest-files.mjs";

const UPLOAD_LOG_PATH = path.join(DATA_DIR, "notes-upload-log.json");
const FORCE_UPLOAD = process.env.FORCE_UPLOAD === "1";

const BUCKET = "notes";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in the environment.");
  process.exit(1);
}

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sourceRoot = process.env.NOTES_SOURCE || manifest.source || NOTES_SOURCE;
const files = collectManifestFiles(manifest);
const summary = summariseManifestFiles(files);
console.log(`Manifest lists ${files.length} objects:`, summary);

// Objects already present in the bucket from the previous round with identical
// storagePath, size and SHA-256 are not sent again. Everything else is uploaded
// and then every served object is fetched back and hashed by verify-upload.mjs.
const alreadyUploaded = new Map();
if (!FORCE_UPLOAD) {
  try {
    const previous = JSON.parse(await readFile(UPLOAD_LOG_PATH, "utf8"));
    for (const record of previous.objects || []) {
      if (record && record.storagePath && record.sha256 && record.bytes && record.status >= 200 && record.status < 300) {
        alreadyUploaded.set(record.storagePath, record);
      }
    }
    console.log(`Previous upload log lists ${alreadyUploaded.size} objects; identical ones will be skipped.`);
  } catch {
    console.log("No previous upload log; every object will be uploaded.");
  }
}

const authHeaders = { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY };

async function api(pathname, init = {}) {
  return fetch(`${SUPABASE_URL}${pathname}`, {
    ...init,
    headers: { ...authHeaders, ...(init.headers || {}) },
  });
}

/* ---------------- bucket ---------------- */
async function ensureBucket() {
  const get = await api(`/storage/v1/bucket/${BUCKET}`);
  if (get.status === 200) {
    const info = await get.json();
    if (!info.public) {
      const upd = await api(`/storage/v1/bucket/${BUCKET}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: BUCKET,
          name: BUCKET,
          public: true,
          file_size_limit: 52428800,
          allowed_mime_types: ["application/pdf", "image/jpeg", "image/webp", "image/png"],
        }),
      });
      if (!upd.ok) throw new Error(`Could not make bucket public: ${upd.status} ${await upd.text()}`);
      console.log(`Bucket "${BUCKET}" updated to public-read.`);
    } else {
      console.log(`Bucket "${BUCKET}" exists and is public-read.`);
    }
    return;
  }
  if (get.status !== 404 && get.status !== 400) {
    throw new Error(`Bucket lookup failed: ${get.status} ${await get.text()}`);
  }
  const created = await api("/storage/v1/bucket", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: true,
      file_size_limit: 52428800,
      allowed_mime_types: ["application/pdf", "image/jpeg", "image/webp", "image/png"],
    }),
  });
  if (!created.ok) throw new Error(`Could not create bucket: ${created.status} ${await created.text()}`);
  console.log(`Bucket "${BUCKET}" created (public-read, free plan, no new project).`);
}

/* ---------------- upload ---------------- */
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const encodeKey = (key) => key.split("/").map(encodeURIComponent).join("/");

async function uploadOne(file) {
  const prev = alreadyUploaded.get(file.storagePath);
  if (prev && prev.sha256 === file.sha256 && prev.bytes === file.bytes) {
    return { status: 200, etag: prev.etag || null, skipped: true };
  }
  const abs = path.join(sourceRoot, file.sourcePath);
  const buffer = await readFile(abs);
  const localSha = sha256(buffer);
  if (localSha !== file.sha256) {
    throw new Error(`local file changed since the manifest was built: ${file.sourcePath}`);
  }
  if (buffer.length !== file.bytes) {
    throw new Error(`local size ${buffer.length} != manifest ${file.bytes}: ${file.sourcePath}`);
  }
  const url = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeKey(file.storagePath)}`;
  let lastError = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/pdf",
          "Cache-Control": "max-age=31536000",
          "x-upsert": "true",
        },
        body: buffer,
      });
      if (res.ok) {
        return { status: res.status, etag: res.headers.get("etag") };
      }
      const text = await res.text().catch(() => "");
      lastError = new Error(`upload ${file.storagePath} failed: ${res.status} ${text}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (error) {
      // Transient network error (reset, DNS, socket closed): retry with backoff.
      lastError = new Error(`upload ${file.storagePath} failed: ${error?.message || error}`);
    }
    await new Promise((r) => setTimeout(r, 500 * attempt));
  }
  throw lastError;
}

await ensureBucket();

const startedAt = new Date().toISOString();
const records = [];
const failures = [];
let skippedCount = 0;
let done = 0;
let cursor = 0;
const CONCURRENCY = 4;

async function worker() {
  for (;;) {
    const index = cursor++;
    if (index >= files.length) return;
    const file = files[index];
    try {
      const result = await uploadOne(file);
      records.push({
        storagePath: file.storagePath,
        group: file.group,
        bytes: file.bytes,
        sha256: file.sha256,
        status: result.status,
        etag: result.etag,
        skipped: Boolean(result.skipped),
      });
      if (result.skipped) skippedCount += 1;
    } catch (error) {
      failures.push({ storagePath: file.storagePath, error: String(error?.message || error) });
      console.error(`FAILED ${file.storagePath}: ${error?.message || error}`);
    }
    done += 1;
    if (done % 25 === 0 || done === files.length) {
      console.log(`  uploaded ${done}/${files.length} (failures ${failures.length})`);
    }
  }
}

console.log(`Uploading ${files.length} PDFs from ${sourceRoot} to ${SUPABASE_URL}/storage/v1/object/${BUCKET}/ …`);
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

records.sort((a, b) => a.storagePath.localeCompare(b.storagePath));
const finishedAt = new Date().toISOString();
const uploadedSummary = {};
for (const r of records) {
  if (!uploadedSummary[r.group]) uploadedSummary[r.group] = { files: 0, bytes: 0 };
  uploadedSummary[r.group].files += 1;
  uploadedSummary[r.group].bytes += r.bytes;
}

await mkdir(DATA_DIR, { recursive: true });
await writeFile(
  UPLOAD_LOG_PATH,
  JSON.stringify(
    {
      startedAt,
      finishedAt,
      bucket: BUCKET,
      publicBase: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}`,
      expected: summary,
      uploaded: uploadedSummary,
      skippedUnchanged: skippedCount,
      failures,
      objects: records,
    },
    null,
    2,
  ) + "\n",
  "utf8",
);

console.log("Upload summary:", uploadedSummary);
console.log(`Objects in manifest: ${files.length}. Uploaded now: ${records.length - skippedCount}. Skipped (already in bucket, identical): ${skippedCount}. Failures: ${failures.length}.`);
console.log(`Log written: data/notes-upload-log.json`);
if (failures.length) process.exitCode = 1;
