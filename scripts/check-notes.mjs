// Validate the notes source tree and write data/notes-check-report.md.
// Run with: npm run notes:check
import { mkdir, writeFile } from "node:fs/promises";
import { analyse, DATA_DIR, REPORT_PATH } from "./notes/lib.mjs";

const { manifest, report } = await analyse({ log: (m) => console.log(m) });
await mkdir(DATA_DIR, { recursive: true });
await writeFile(REPORT_PATH, report, "utf8");

console.log(report);
console.log(`\nReport written: ${REPORT_PATH}`);
if (manifest.failures.length) process.exitCode = 1;
