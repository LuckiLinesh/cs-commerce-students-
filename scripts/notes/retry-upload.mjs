// Re-upload ONLY the storage paths named on the command line, and only after the
// local file's SHA-256 and byte size still equal the manifest. Used to recover
// transient network failures without touching any other object.
//
// Run: node --env-file=.env.test.local scripts/notes/retry-upload.mjs <storagePath> [...]
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, optional NOTES_SOURCE.

import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { MANIFEST_PATH, NOTES_SOURCE } from "./lib.mjs";
import { collectManifestFiles } from "./manifest-files.mjs";

const BUCKET = "notes";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in the environment.");
  process.exit(1);
}

const wanted = process.argv.slice(2);
if (wanted.length === 0) {
  console.error("Pass one or more storage paths to retry.");
  process.exit(1);
}

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const sourceRoot = process.env.NOTES_SOURCE || manifest.source || NOTES_SOURCE;
const files = collectManifestFiles(manifest);
const byPath = new Map(files.map((f) => [f.storagePath, f]));
const authHeaders = { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY };
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const encodeKey = (key) => key.split("/").map(encodeURIComponent).join("/");

let failed = 0;
for (const storagePath of wanted) {
  const file = byPath.get(storagePath);
  if (!file) {
    console.error(`NOT IN MANIFEST ${storagePath}`);
    failed += 1;
    continue;
  }
  const buffer = await readFile(path.join(sourceRoot, file.sourcePath));
  const localSha = sha256(buffer);
  if (localSha !== file.sha256 || buffer.length !== file.bytes) {
    console.error(`REFUSED ${storagePath}: local file no longer matches the manifest. Report this; do not upload.`);
    failed += 1;
    continue;
  }
  const url = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeKey(storagePath)}`;
  let lastError = null;
  let ok = false;
  for (let attempt = 1; attempt <= 5; attempt++) {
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
        console.log(`uploaded ${storagePath} (${buffer.length} bytes, sha ${localSha.slice(0, 16)}…) status ${res.status}`);
        ok = true;
        break;
      }
      const text = await res.text().catch(() => "");
      lastError = new Error(`HTTP ${res.status} ${text.slice(0, 200)}`);
      if (res.status !== 429 && res.status < 500) break;
    } catch (error) {
      lastError = error;
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
  if (!ok) {
    console.error(`FAILED ${storagePath}: ${lastError?.message || lastError}`);
    failed += 1;
  }
}

if (failed) {
  console.error(`${failed} of ${wanted.length} retries failed.`);
  process.exitCode = 1;
} else {
  console.log(`All ${wanted.length} retried objects uploaded. Verification is a separate step.`);
}
