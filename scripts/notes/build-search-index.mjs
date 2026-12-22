// Build the static client-side search index from the manifest + generated chapter
// descriptions. This is the ONLY search data the browser loads: /notes-search-index.json
// is fetched when /search opens or when the Ctrl+K palette is opened, so ordinary
// pages (class, subject, chapter) never download it.
//
// Run: node scripts/notes/build-search-index.mjs
// Writes: public/notes-search-index.json

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR, MANIFEST_PATH } from "./lib.mjs";

const DESCRIPTIONS_PATH = path.join(DATA_DIR, "notes-descriptions.json");
const OUT_PATH = path.join(path.dirname(DATA_DIR), "public", "notes-search-index.json");
const STANDARD_TYPES = ["Notes", "Quick Revision", "Definitions", "Formula Sheet", "MCQs", "Short Answers", "Long Answers", "Practice Test"];

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
let descriptions = {};
try {
  descriptions = JSON.parse(await readFile(DESCRIPTIONS_PATH, "utf8"));
} catch {
  descriptions = {};
}

const subjects = [];
const chapters = [];
const presentTypes = new Set();

for (const cls of ["11", "12"]) {
  for (const subject of manifest.classes[cls].subjects) {
    if (!subject.chapters.length) continue;
    let fileCount = 0;
    const ordered = subject.chapters.slice().sort((a, b) => a.order - b.order);
    for (const chapter of ordered) {
      if (!chapter.files.length) continue;
      const key = `${cls}/${subject.slug}/${chapter.slug}`;
      const files = chapter.files.map((f) => {
        presentTypes.add(f.type);
        return { id: f.id, type: f.type, filename: f.filename, bytes: f.bytes, pages: f.pages };
      });
      fileCount += files.length;
      chapters.push({
        id: key,
        slug: chapter.slug,
        cls,
        subject: subject.slug,
        subjectName: subject.name,
        name: chapter.name,
        book: chapter.section || null,
        description: descriptions[key]?.text || "",
        files,
        missing: chapter.missing || [],
        expected: chapter.expectedTypes?.length || 0,
      });
    }
    subjects.push({ slug: subject.slug, name: subject.name, cls, chapters: ordered.filter((c) => c.files.length > 0).length, files: fileCount });
  }
}

const index = {
  version: 2,
  generatedAt: manifest.generatedAt,
  subjects,
  fileTypes: STANDARD_TYPES.filter((t) => presentTypes.has(t)),
  chapters,
};

await writeFile(OUT_PATH, JSON.stringify(index) + "\n", "utf8");
const bytes = Buffer.byteLength(JSON.stringify(index));
console.log(`Search index: ${chapters.length} chapters, ${subjects.length} subject libraries, ${bytes} bytes in ${OUT_PATH}`);
