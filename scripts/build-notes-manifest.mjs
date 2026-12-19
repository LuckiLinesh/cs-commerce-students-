// Walk the notes source tree, validate every PDF, and write data/notes-manifest.json.
// Run with: npm run notes:build
import { mkdir, writeFile } from "node:fs/promises";
import { analyse, DATA_DIR, MANIFEST_PATH } from "./notes/lib.mjs";

const { manifest } = await analyse({ log: (m) => console.log(m) });
await mkdir(DATA_DIR, { recursive: true });
await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");

console.log(`Manifest written: ${MANIFEST_PATH}`);
console.log(
  `Published ${manifest.totals.files} files in ${manifest.totals.chapters} chapters across ${manifest.totals.subjects} subjects. Problems: ${manifest.failures.length}.`,
);
if (manifest.failures.length) {
  for (const f of manifest.failures) console.log(`  - [${f.scope}] ${f.message}`);
}
