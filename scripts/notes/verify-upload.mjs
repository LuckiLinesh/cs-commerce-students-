// Prove the upload: fetch every published object back over the same public URLs the
// site uses (no auth), hash the bytes with SHA-256 and compare with the manifest.
// On the first real mismatch it stops and reports — it never re-uploads.
//
// Run: node scripts/notes/verify-upload.mjs
// Env: NOTES_PUBLIC_BASE (optional; defaults to the Supabase public bucket URL).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { MANIFEST_PATH, DATA_DIR } from "./lib.mjs";
import { collectManifestFiles, summariseManifestFiles } from "./manifest-files.mjs";

// Objects are stored in the public bucket "notes" under keys that already start
// with "notes/" (the manifest storagePath), so the public base includes the bucket.
const DEFAULT_BASE = "https://gpaaftblnwmhhhrawwoa.supabase.co/storage/v1/object/public/notes";
const PUBLIC_BASE = (process.env.NOTES_PUBLIC_BASE || DEFAULT_BASE).replace(/\/+$/, "");
const CONCURRENCY = 4;

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const files = collectManifestFiles(manifest);
const expectedSummary = summariseManifestFiles(files);
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const encodeKey = (key) => key.split("/").map(encodeURIComponent).join("/");

let aborted = null;
let cursor = 0;
let done = 0;
const records = [];
const mismatches = [];
const errors = [];

async function fetchOne(file) {
  const url = `${PUBLIC_BASE}/${encodeKey(file.storagePath)}`;
  let lastError = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        lastError = new Error(`HTTP ${res.status} ${text.slice(0, 200)}`);
        if (res.status === 429 || res.status >= 500) {
          await new Promise((r) => setTimeout(r, 500 * attempt));
          continue;
        }
        break;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      const fetchedSha = sha256(buffer);
      const match = fetchedSha === file.sha256 && buffer.length === file.bytes;
      return {
        storagePath: file.storagePath,
        group: file.group,
        filename: file.filename,
        expectedSha256: file.sha256,
        fetchedSha256: fetchedSha,
        expectedBytes: file.bytes,
        fetchedBytes: buffer.length,
        contentType: res.headers.get("content-type"),
        status: res.status,
        match,
      };
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastError;
}

async function worker() {
  for (;;) {
    if (aborted) return;
    const index = cursor++;
    if (index >= files.length) return;
    const file = files[index];
    try {
      const record = await fetchOne(file);
      records.push(record);
      if (!record.match) {
        mismatches.push(record);
        errors.push({ storagePath: file.storagePath, error: "SHA-256 or size mismatch" });
        if (!aborted) {
          aborted = `First mismatch: ${file.storagePath} expected ${file.sha256} (${file.bytes} bytes), got ${record.fetchedSha256} (${record.fetchedBytes} bytes)`;
          console.error(`MISMATCH ${aborted}`);
        }
      }
    } catch (error) {
      errors.push({ storagePath: file.storagePath, error: String(error?.message || error) });
      console.error(`ERROR ${file.storagePath}: ${error?.message || error}`);
    }
    done += 1;
    if (done % 25 === 0 || done === files.length) {
      console.log(`  verified ${done}/${files.length} (mismatches ${mismatches.length}, errors ${errors.length})`);
    }
  }
}

console.log(`Fetching ${files.length} public objects from ${PUBLIC_BASE}/notes/ …`);
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

records.sort((a, b) => a.storagePath.localeCompare(b.storagePath));
const countByGroup = (group) => {
  const all = records.filter((r) => r.group === group);
  return { checked: all.length, matched: all.filter((r) => r.match).length, expected: expectedSummary[group]?.files ?? 0 };
};
const summary = { library: countByGroup("library") };
const totals = {
  checked: records.length,
  matched: records.filter((r) => r.match).length,
  expected: files.length,
  bytesFetched: records.reduce((n, r) => n + r.fetchedBytes, 0),
};

const proof = {
  verifiedAt: new Date().toISOString(),
  publicBase: PUBLIC_BASE,
  aborted,
  summary,
  totals,
  mismatches,
  errors,
  objects: records,
};

await mkdir(DATA_DIR, { recursive: true });
await writeFile("data/notes-upload-proof.json", JSON.stringify(proof, null, 2) + "\n", "utf8");

const ok = !aborted && mismatches.length === 0 && errors.length === 0 && totals.matched === files.length && totals.checked === files.length;
const lines = [];
lines.push("# Upload proof — SHA-256 fetched back from public storage");
lines.push("");
lines.push(`Verified ${new Date(proof.verifiedAt).toUTCString()} by fetching every published object back from \`${PUBLIC_BASE}/notes/…\` with no authentication and comparing SHA-256 and byte size with the manifest. Generated by \`scripts/notes/verify-upload.mjs\`; do not edit by hand.`);
lines.push("");
lines.push("| Group | Matched | Expected |");
lines.push("| --- | --- | --- |");
lines.push(`| Notes and PYQ paper PDFs | **${summary.library.matched} / ${summary.library.expected}** | ${summary.library.expected} |`);
lines.push(`| **All served objects** | **${totals.matched} / ${totals.expected}** | ${totals.expected} |`);
lines.push("");
lines.push(`Bytes fetched back: ${totals.bytesFetched.toLocaleString("en-US")} (${(totals.bytesFetched / 1024 / 1024).toFixed(1)} MB).`);
lines.push("");
lines.push("Index PDFs are excluded from the manifest on purpose: they are never uploaded, linked or served.");
lines.push("");
if (ok) {
  lines.push(`Result: **${totals.matched} of ${totals.expected} served PDFs match the source SHA-256 and byte size exactly, 0 mismatches.** Nothing was re-saved, compressed or renamed.`);
} else {
  lines.push(`Result: **FAILED** — ${totals.matched} of ${totals.expected} matched.`);
  if (aborted) lines.push("", aborted);
  lines.push("", "## Mismatches", "");
  for (const m of mismatches) {
    lines.push(`- \`${m.storagePath}\` — expected \`${m.expectedSha256}\` (${m.expectedBytes} bytes), got \`${m.fetchedSha256}\` (${m.fetchedBytes} bytes)`);
  }
  lines.push("", "## Errors", "");
  for (const e of errors) lines.push(`- \`${e.storagePath}\` — ${e.error}`);
}
lines.push("");
lines.push("## Per-object results");
lines.push("");
lines.push("| storagePath | Group | Bytes | SHA-256 (fetched = manifest) |");
lines.push("| --- | --- | --- | --- |");
for (const r of records) {
  lines.push(`| \`${r.storagePath}\` | ${r.group} | ${r.fetchedBytes} | ${r.match ? "match" : "**MISMATCH**"} \`${r.fetchedSha256.slice(0, 16)}…\` |`);
}
lines.push("");
await writeFile("data/notes-upload-proof.md", lines.join("\n"), "utf8");

console.log("Summary:", JSON.stringify(summary));
console.log(`Totals: ${totals.matched}/${totals.expected} matched, ${errors.length} errors.`);
console.log("Proof written: data/notes-upload-proof.md, data/notes-upload-proof.json");
if (!ok) process.exitCode = 1;
