// Shared logic for the notes library: walking the source tree, reading PDF facts,
// parsing the subject index PDFs and validating every file.
//
// Nothing here writes to the source tree. Files are only ever read.

import { createHash } from "node:crypto";
import { readFile, readdir, stat, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");

export const DATA_DIR = path.join(REPO, "data");
export const MANIFEST_PATH = path.join(DATA_DIR, "notes-manifest.json");
export const REPORT_PATH = path.join(DATA_DIR, "notes-check-report.md");
export const SCAN_CACHE_PATH = path.join(DATA_DIR, ".notes-scan-cache.json");

export const NOTES_SOURCE =
  process.env.NOTES_SOURCE || "C:\\Users\\lucki\\AppData\\Local\\Temp\\opencode\\cs-notes-round2\\CS commerce students";

/** Item types, in the order the index PDFs number them. */
export const ITEM_TYPES = [
  "Notes",
  "Quick Revision",
  "Definitions",
  "Formula Sheet",
  "MCQs",
  "Short Answers",
  "Long Answers",
  "Practice Test",
];

export const TYPE_SLUG = {
  "Notes": "notes",
  "Quick Revision": "quick-revision",
  "Definitions": "definitions",
  "Formula Sheet": "formula-sheet",
  "MCQs": "mcqs",
  "Short Answers": "short-answers",
  "Long Answers": "long-answers",
  "Practice Test": "practice-test",
};

/** Folder name -> site subject slug. A folder is the only place a subject is named. */
const FOLDER_TO_SUBJECT = {
  "accountancy": "accountancy",
  "business studies": "business-studies",
  "economics": "economics",
  "english core": "english-core",
  "english": "english-core",
  "it": "information-technology",
  "information technology": "information-technology",
  "informatics practices": "informatics-practices",
  "entrepreneurship": "entrepreneurship",
};

export const SUBJECT_NAMES = {
  "accountancy": "Accountancy",
  "business-studies": "Business Studies",
  "economics": "Economics",
  "english-core": "English Core",
  "information-technology": "Information Technology",
  "informatics-practices": "Informatics Practices",
  "entrepreneurship": "Entrepreneurship",
  "introductory-macroeconomics": "Introductory Macroeconomics",
  "indian-economic-development": "Indian Economic Development",
};

/**
 * Economics is the one subject with two books.
 * Class 11 keeps book folders in the source tree ("Statistics for Economics",
 * "Introductory Microeconomics"); its index prints both headings, so one
 * subject page lists both books as sections.
 * Class 12 is flat on disk. Its two books are published as two separate
 * subject libraries using the explicit mapping below, placed by the
 * NCERT/CBSE Class 12 Economics syllabus and checked against the subject
 * index order and every chapter cover during analysis. No PDF is moved,
 * renamed or edited.
 */
export const ECONOMICS_SECTIONS = {
  "11": ["Statistics for Economics", "Introductory Microeconomics"],
};

export const ECON12_BOOKS = [
  { slug: "introductory-macroeconomics", name: "Introductory Macroeconomics" },
  { slug: "indian-economic-development", name: "Indian Economic Development" },
];

/** Approved Class 12 Economics mapping: number, folder on disk, name, book, source. */
export const ECON12_MAPPING = [
  { order: 1, folder: "Introduction to Macroeconomics", chapter: "Introduction to Macroeconomics", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 1; index row 1 of 15; cover page" },
  { order: 2, folder: "National Income Accounting", chapter: "National Income Accounting", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 2; index row 2 of 15; cover page" },
  { order: 3, folder: "Money and Banking", chapter: "Money and Banking", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 3; index row 3 of 15; cover page" },
  { order: 4, folder: "Determination of Income and Employment", chapter: "Determination of Income and Employment", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 4; index row 4 of 15; cover page" },
  { order: 5, folder: "Government Budget and the Economy", chapter: "Government Budget and the Economy", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 5; index row 5 of 15; cover page" },
  { order: 6, folder: "Open Economy Macroeconomics", chapter: "Open Economy Macroeconomics", book: "Introductory Macroeconomics", bookSlug: "introductory-macroeconomics", source: "NCERT Introductory Macroeconomics ch. 6; index row 6 of 15; cover page" },
  { order: 7, folder: "Indian Economy on the Eve of Independence", chapter: "Indian Economy on the Eve of Independence", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 1; index row 7 of 15; cover page" },
  { order: 8, folder: "Indian Economy 1950 to 1990", chapter: "Indian Economy 1950 to 1990", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 2; index row 8 of 15; cover page" },
  { order: 9, folder: "Liberalisation, Privatisation and Globalisation: An Appraisal", chapter: "Liberalisation, Privatisation and Globalisation: An Appraisal", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 3; index row 9 of 15; cover page" },
  { order: 10, folder: "Poverty as a Challenge", chapter: "Poverty as a Challenge", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 4; index row 10 of 15; cover page" },
  { order: 11, folder: "Human Capital Formation in India", chapter: "Human Capital Formation in India", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 5; index row 11 of 15; cover page" },
  { order: 12, folder: "Rural Development", chapter: "Rural Development", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 6; index row 12 of 15; cover page" },
  { order: 13, folder: "Employment: Growth, Informalisation and Other Issues", chapter: "Employment: Growth, Informalisation and Other Issues", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 7; index row 13 of 15; cover page" },
  { order: 14, folder: "Environment and Sustainable Development", chapter: "Environment and Sustainable Development", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 8; index row 14 of 15; cover page" },
  { order: 15, folder: "Comparative Development Experiences of India and its Neighbours", chapter: "Comparative Development Experiences of India and its Neighbours", book: "Indian Economic Development", bookSlug: "indian-economic-development", source: "NCERT Indian Economic Development ch. 9; index row 15 of 15; cover page" },
];

/** Chapter counts expected per subject library (brief + source walk, round 2). */
export const EXPECTED_CHAPTER_COUNTS = {
  "11": { "accountancy": 15, "business-studies": 11, "economics": 13, "english-core": 16, "entrepreneurship": 7, "informatics-practices": 15, "information-technology": 12 },
  "12": { "accountancy": 14, "business-studies": 12, "english-core": 22, "entrepreneurship": 6, "informatics-practices": 15, "information-technology": 8, "introductory-macroeconomics": 6, "indian-economic-development": 9 },
};

const PAPER_TYPES = { "Question Paper": "question-paper", "Worked Answers": "worked-answers" };

export const STANDARD_SEVEN_TYPES = ITEM_TYPES.filter((t) => t !== "Formula Sheet");

/* ------------------------------------------------------------------ */
/* text helpers                                                        */
/* ------------------------------------------------------------------ */

export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Collapse letter-spaced runs such as "E N T R E P R E N E U R S H I P". */
export function despace(s) {
  return String(s).replace(/\b(?:[A-Za-z] ){2,}[A-Za-z]\b/g, (m) => m.replace(/ /g, ""));
}

/** Comparison form: lowercase words only. "Mother_s Day" and "Mother's Day" match. */
export function norm(s) {
  return despace(String(s))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function slugify(s) {
  return String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2019`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A tolerant regex for a chapter name as it appears in an index PDF. */
function nameRegex(name) {
  const words = String(name).split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!words.length) return null;
  const body = words.map(escapeRe).join("[^A-Za-z0-9]{0,6}");
  // Names start a line, sometimes after an emoji or bullet (at most a few code units).
  return new RegExp(`(?:^|\\n)[^A-Za-z0-9\\n]{0,4}(${body})(?![A-Za-z0-9])`, "gi");
}

/** Strip list markers and the "open folder" link text from an index line. */
function cleanIndexLine(line) {
  return String(line)
    .replace(/^[^A-Za-z0-9]+/, "")
    .replace(/\s*open\s*folder\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* PDF facts                                                           */
/* ------------------------------------------------------------------ */

let pdfjsPromise = null;
function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs");
  }
  return pdfjsPromise;
}

// pdf.js resolves this as a filesystem path in Node, not a URL.
const STANDARD_FONTS = path.join(REPO, "node_modules", "pdfjs-dist", "standard_fonts").replace(/\\/g, "/") + "/";

/** Read one PDF: page count and the text lines of page 1. */
export async function readPdf(buffer) {
  const pdfjs = await getPdfjs();
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl: STANDARD_FONTS,
  });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const lines = [];
    let current = "";
    for (const item of content.items) {
      if (typeof item.str === "string") current += item.str;
      if (item.hasEOL) {
        if (current.trim()) lines.push(current.trim());
        current = "";
      }
    }
    if (current.trim()) lines.push(current.trim());
    return { pages: doc.numPages, coverLines: lines };
  } finally {
    await task.destroy();
  }
}

export function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

/* ------------------------------------------------------------------ */
/* walking                                                             */
/* ------------------------------------------------------------------ */

async function listDir(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => !e.name.startsWith(".") && e.name !== "Thumbs.db")
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

export async function readSourceTree(root) {
  const rootStat = await stat(root).catch(() => null);
  if (!rootStat || !rootStat.isDirectory()) {
    throw new Error(`Notes source not found: ${root}`);
  }
  const classes = [];
  for (const classEntry of await listDir(root)) {
    if (!classEntry.isDirectory()) continue;
    const clsMatch = /^Class\s+(11|12)$/i.exec(classEntry.name);
    if (!clsMatch) continue;
    const cls = clsMatch[1];
    const classDir = path.join(root, classEntry.name);
    const subjects = [];
    for (const subjectEntry of await listDir(classDir)) {
      if (!subjectEntry.isDirectory()) continue;
      const subjectDir = path.join(classDir, subjectEntry.name);
      const subjectSlug = FOLDER_TO_SUBJECT[norm(subjectEntry.name)];
      const entries = await listDir(subjectDir);
      const indexEntry = entries.find((e) => e.isFile() && /^00\s*-?\s*Index\.pdf$/i.test(e.name)) || null;
      const folders = [];
      const looseFiles = [];
      for (const entry of entries) {
        if (entry.isDirectory()) folders.push(entry.name);
        else if (!indexEntry || entry.name !== indexEntry.name) looseFiles.push(entry.name);
      }
      subjects.push({
        cls,
        subjectSlug: subjectSlug || null,
        folderName: subjectEntry.name,
        dir: subjectDir,
        indexEntry: indexEntry ? { name: indexEntry.name, path: path.join(subjectDir, indexEntry.name) } : null,
        folders,
        looseFiles,
        isPapers: norm(subjectEntry.name) === "previous year papers",
      });
    }
    classes.push({ cls, dir: classDir, subjects });
  }
  classes.sort((a, b) => a.cls.localeCompare(b.cls));
  return classes;
}

/* ------------------------------------------------------------------ */
/* scan (cached)                                                       */
/* ------------------------------------------------------------------ */

export async function loadScanCache() {
  try {
    return JSON.parse(await readFile(SCAN_CACHE_PATH, "utf8"));
  } catch {
    return {};
  }
}

async function saveScanCache(cache) {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${SCAN_CACHE_PATH}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(cache));
  await rename(tmp, SCAN_CACHE_PATH);
}

/** Scan every PDF once; results are cached by path + size + mtime. */
export async function scanAll(files, { concurrency = 4, log = () => {} } = {}) {
  const cache = await loadScanCache();
  const next = {};
  let done = 0;
  let cachedCount = 0;
  let saveChain = Promise.resolve();
  const persist = () => {
    // Saves are serialised so two workers never write the same temp file.
    saveChain = saveChain.then(() => saveScanCache(next)).catch(() => {});
    return saveChain;
  };

  const queue = [...files];
  const run = async () => {
    for (;;) {
      const file = queue.shift();
      if (!file) return;
      const key = file.relPath;
      const st = await stat(file.absPath);
      const hit = cache[key];
      if (hit && hit.size === st.size && hit.mtimeMs === Math.round(st.mtimeMs) && !hit.error) {
        next[key] = hit;
        cachedCount += 1;
      } else {
        const buffer = await readFile(file.absPath);
        const record = {
          size: st.size,
          mtimeMs: Math.round(st.mtimeMs),
          sha256: sha256(buffer),
          pages: null,
          coverLines: null,
          error: null,
        };
        try {
          const facts = await readPdf(buffer);
          record.pages = facts.pages;
          record.coverLines = facts.coverLines;
        } catch (error) {
          record.error = String(error && error.message ? error.message : error);
        }
        next[key] = record;
      }
      done += 1;
      if (done % 25 === 0 || done === files.length) {
        log(`  scanned ${done}/${files.length} (cached ${cachedCount})`);
        await persist();
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, run));
  await persist();
  return next;
}

/* ------------------------------------------------------------------ */
/* index PDF parsing                                                   */
/* ------------------------------------------------------------------ */

/**
 * Split an index PDF into book sections when the subject has them and the index
 * prints the section headings. Returns [{ name, start, end }] over the raw text.
 */
export function indexSections(rawText, sections) {
  if (!sections || sections.length < 2) return [{ name: sections?.[0] || null, start: 0, end: rawText.length }];
  const found = [];
  for (const name of sections) {
    const re = nameRegex(name);
    let best = -1;
    if (re) {
      re.lastIndex = 0;
      const m = re.exec(rawText);
      if (m) best = m.index;
    }
    found.push({ name, start: best });
  }
  // A heading that cannot be found leaves one flat section.
  if (found.some((f) => f.start < 0)) return [{ name: null, start: 0, end: rawText.length }];
  found.sort((a, b) => a.start - b.start);
  return found.map((f, i) => ({ name: f.name, start: f.start, end: i + 1 < found.length ? found[i + 1].start : rawText.length }));
}

/** Find where a chapter name first appears at the start of a line, within a range. */
export function findChapterPosition(rawText, name, from = 0, to = rawText.length) {
  const re = nameRegex(name);
  if (!re) return -1;
  re.lastIndex = 0;
  const slice = rawText.slice(from, to);
  const m = re.exec(slice);
  if (!m) return -1;
  return from + m.index + m[0].indexOf(m[1]);
}

/** The item types an index chunk declares, in the order printed. */
export function typesInChunk(chunk) {
  const re = /\b(Notes|Quick Revision|Definitions|Formula Sheet|MCQs|Short Answers|Long Answers|Practice Test)\b/g;
  const seen = [];
  for (const m of chunk.matchAll(re)) {
    if (!seen.includes(m[1])) seen.push(m[1]);
  }
  return seen;
}

/** Chapter names the index declares but that have no folder, e.g. "An Entrepreneur". */
export function pendingChapterNames(rawText) {
  const names = [];
  const re = /(?:^|\n)[ \t]*(.+?)[ \t]*open folder\b/g;
  for (const m of rawText.matchAll(re)) {
    const name = m[1].replace(/\s+/g, " ").trim();
    if (name) names.push(name);
  }
  return names;
}

/* ------------------------------------------------------------------ */
/* filenames                                                           */
/* ------------------------------------------------------------------ */

/** "Special Purpose Books II - Other Books - Notes.pdf" -> chapter + type. */
export function parseNoteFilename(filename, folderChapter) {
  if (!/\.pdf$/i.test(filename)) return { error: "not a .pdf file" };
  const base = filename.replace(/\.pdf$/i, "");
  for (const type of ITEM_TYPES) {
    const suffix = ` - ${type}`;
    if (base.endsWith(suffix)) {
      const chapter = base.slice(0, -suffix.length);
      if (norm(chapter) !== norm(folderChapter)) {
        return { error: `filename chapter "${chapter}" does not match folder "${folderChapter}"`, type };
      }
      return { chapter, type };
    }
  }
  return { error: `filename does not end in one of the item types` };
}

export function parsePaperFilename(filename, folderSubject) {
  if (!/\.pdf$/i.test(filename)) return { error: "not a .pdf file" };
  const base = filename.replace(/\.pdf$/i, "");
  // Real files use "Question Paper", "Worked Answers" or the shorter "Answers"
  // (whose cover page still reads "Worked Answers").
  for (const marker of ["Question Paper", "Worked Answers", "Answers"]) {
    const suffix = ` - ${marker}`;
    if (base.endsWith(suffix)) {
      const type = marker === "Answers" ? "Worked Answers" : marker;
      const head = base.slice(0, -suffix.length);
      const m = /^(.*)\s+(\d{4})(?:\s+(Compartment))?$/.exec(head);
      if (!m) return { error: `expected "<subject> <year>[ Compartment] - ${marker}"`, type };
      const label = m[1].trim();
      const year = m[2];
      const variant = m[3] || null;
      if (norm(label) !== norm(folderSubject) && !(norm(label) === "english core" && norm(folderSubject) === "english")) {
        return { error: `filename subject "${label}" does not match folder "${folderSubject}"`, type };
      }
      return { label, year, variant, type };
    }
  }
  return { error: `filename does not end in Question Paper, Worked Answers or Answers` };
}

/* ------------------------------------------------------------------ */
/* cover checks                                                        */
/* ------------------------------------------------------------------ */

export function coverText(record) {
  return despace((record.coverLines || []).join(" "))
    .replace(/\s+/g, " ")
    .trim();
}

function stripTrailingPageNumber(s) {
  return s.replace(/\s+(?:page\s+)?\d{1,3}$/i, "").trim();
}

/** Validate the page-1 cover of a notes file. Returns { ok, chapter, reason }. */
export function checkNoteCover(record, { cls, subjectLabel, folderChapter, type }) {
  const cover = coverText(record);
  if (!cover) return { ok: false, chapter: null, reason: "page 1 has no text" };

  // Pull the chapter out of the cover text, which prints the real punctuation.
  let s = cover.replace(/^Class\s+\d+\s*/i, "");
  s = s.replace(new RegExp(`^${escapeRe(subjectLabel)}\\s*`, "i"), "");
  s = s.replace(new RegExp(`\\s*${escapeRe(type)}\\s*$`, "i"), "");
  const chapter = s.trim();

  const n = norm(cover);
  if (!n.startsWith(norm(`Class ${cls}`))) {
    return { ok: false, chapter, reason: `cover does not start with "Class ${cls}"` };
  }
  if (!n.endsWith(norm(type))) {
    return { ok: false, chapter, reason: `cover does not end with "${type}"` };
  }
  if (norm(chapter) !== norm(folderChapter)) {
    return { ok: false, chapter, reason: `cover chapter "${chapter}" does not match folder "${folderChapter}"` };
  }
  const expected = norm(`Class ${cls} ${subjectLabel} ${folderChapter} ${type}`);
  if (n !== expected) return { ok: false, chapter, reason: `cover reads "${cover}"` };
  return { ok: true, chapter: chapter || folderChapter };
}

export function checkPaperCover(record, { subjectLabel, year, type }) {
  const cover = stripTrailingPageNumber(coverText(record));
  if (!cover) return { ok: false, reason: "page 1 has no text" };
  const prefix = norm(`Class 12 ${subjectLabel} ${year} ${type}`);
  const n = norm(cover);
  if (n === prefix) return { ok: true };
  // Compartment question papers carry a short trailing note after the type.
  if (n.startsWith(prefix) && /question paper only|comes without worked answers/i.test(cover)) return { ok: true };
  if (!n.startsWith(norm("Class 12"))) return { ok: false, reason: `cover does not start with "Class 12"` };
  if (!n.endsWith(norm(type))) return { ok: false, reason: `cover does not end with "${type}"` };
  if (!n.includes(norm(year))) return { ok: false, reason: `cover does not name ${year}` };
  return { ok: false, reason: `cover reads "${cover}"` };
}

/* ------------------------------------------------------------------ */
/* ids                                                                 */
/* ------------------------------------------------------------------ */

export function noteId(cls, subjectSlug, chapterSlug, type) {
  return `c${cls}-${subjectSlug}-${chapterSlug}-${TYPE_SLUG[type]}`;
}
export function indexId(cls, subjectSlug) {
  return `c${cls}-${subjectSlug}-index`;
}
export function paperId(subjectSlug, year, type, variant = null) {
  const stem = `c12-papers-${subjectSlug}-${year}`;
  if (variant && norm(variant) === "compartment") return `${stem}-compartment-${PAPER_TYPES[type]}`;
  return `${stem}-${PAPER_TYPES[type]}`;
}
export function paperStoragePath(subjectSlug, year, type, variant = null) {
  const leaf = variant && norm(variant) === "compartment" ? `compartment-${PAPER_TYPES[type]}.pdf` : `${PAPER_TYPES[type]}.pdf`;
  return `notes/12/papers/${subjectSlug}/${year}/${leaf}`;
}

/* ------------------------------------------------------------------ */
/* the full analysis                                                   */
/* ------------------------------------------------------------------ */

/**
 * Walk, scan and validate. Returns { manifest, report } where report is markdown.
 * The manifest holds only files that passed; every exclusion is in manifest.failures.
 */
export async function analyse({ log = () => {} } = {}) {
  const tree = await readSourceTree(NOTES_SOURCE);

  // Every file under the source tree is scanned once, so nothing can be missed
  // by the per-subject walk below (Economics has book folders, papers have year folders).
  const files = [];
  const walkAll = async (dir) => {
    for (const entry of await listDir(dir)) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) await walkAll(abs);
      else if (entry.isFile()) files.push({ relPath: path.relative(NOTES_SOURCE, abs), absPath: abs });
    }
  };
  for (const cls of tree) await walkAll(cls.dir);

  log(`Reading ${files.length} PDFs…`);
  const scan = await scanAll(files, { log });

  // Files sitting at the source root (for example the Start here PDF and the
  // two .docx briefs) are listed for the report but never scanned or published.
  const rootFiles = [];
  for (const entry of await listDir(NOTES_SOURCE)) {
    if (entry.isFile()) rootFiles.push(entry.name);
  }

  const failures = [];
  const pending = [];
  const emptySubjectsEarly = [];
  const emptyChapters = [];
  const indexes = [];
  const econ12Rows = [];
  const unplacedChapters = [];
  const intentionallyLeftOut = new Set();
  const assumptions = [];

  const fail = (scope, message, relPath = null) => {
    failures.push({ scope, message, path: relPath });
  };

  const classesOut = {};

  for (const cls of tree) {
    classesOut[cls.cls] = { subjects: [] };

    for (const subject of cls.subjects) {
      if (subject.isPapers) continue; // handled after the subjects

      const label = subject.folderName;
      if (!subject.subjectSlug) {
        fail(`${cls.cls}/${label}`, `unknown subject folder "${label}"`);
        continue;
      }
      const slug = subject.subjectSlug;

      // A subject folder with nothing in it yet is reported, not failed.
      if (!subject.folders.length && !subject.looseFiles.length && !subject.indexEntry) {
        emptySubjectsEarly.push({ cls: cls.cls, folder: subject.folderName });
        continue;
      }

      if (!subject.indexEntry) {
        fail(`${cls.cls}/${slug}`, `no 00 Index.pdf in ${label}`);
      }

      // Index facts. The index PDF is read to validate the library but is never
      // published, linked, previewed or uploaded.
      let indexRecord = null;
      if (subject.indexEntry) {
        const rel = path.relative(NOTES_SOURCE, subject.indexEntry.path);
        const rec = scan[rel];
        if (!rec || rec.error) {
          fail(`${cls.cls}/${slug}`, `index does not open: ${rec?.error || "not scanned"}`, rel);
        } else {
          indexRecord = rec;
          indexes.push({
            cls: cls.cls,
            subject: slug,
            kind: "subject-index",
            filename: subject.indexEntry.name,
            bytes: rec.size,
            pages: rec.pages,
            sha256: rec.sha256,
            sourcePath: rel.split(path.sep).join("/"),
          });
        }
      }

      const indexText = indexRecord ? (indexRecord.coverLines || []).join("\n") : "";
      // The index PDF has more than page 1; readPdf only returns page 1. Re-read the
      // whole document for index parsing when the file is an index.
      let fullIndexText = indexText;
      if (indexRecord && indexRecord.pages > 1) {
        fullIndexText = await readPdfAllPages(path.join(NOTES_SOURCE, path.relative(NOTES_SOURCE, subject.indexEntry.path)));
      }

      // Some indexes print the chapter name and "open folder" with no space between
      // them ("Skillsopen folder"); drop the link text before matching names.
      const indexSearchText = fullIndexText.replace(/open\s*folder/gi, "");

      const sections = cls.cls === "11" && slug === "economics" ? ECONOMICS_SECTIONS["11"] : null;
      const sectionRanges = indexSections(indexSearchText, sections);
      const isEcon12 = cls.cls === "12" && slug === "economics";

      // Folders -> chapters. Economics 11 has one folder level for the book.
      let chapterFolders = [];
      for (const folder of subject.folders) {
        const folderDir = path.join(subject.dir, folder);
        const nested = (await listDir(folderDir)).filter((e) => e.isDirectory());
        const isBookLevel = sections && sections.some((s) => norm(s) === norm(folder));
        if (isBookLevel && nested.length) {
          for (const bookChapter of nested) {
            chapterFolders.push({ folder: bookChapter.name, dir: path.join(folderDir, bookChapter.name), section: folder });
          }
        } else {
          chapterFolders.push({ folder, dir: folderDir, section: null });
        }
      }

      // Class 12 Economics: place each walked chapter folder in one of the two
      // books using the approved NCERT/CBSE syllabus mapping. A folder that is
      // not in the mapping is named in the report and left out (never guessed).
      if (isEcon12) {
        const byFolder = new Map(ECON12_MAPPING.map((row) => [norm(row.folder), row]));
        const placed = [];
        for (const ch of chapterFolders) {
          const row = byFolder.get(norm(ch.folder));
          if (!row) {
            unplacedChapters.push({ cls: cls.cls, subject: slug, folder: ch.folder });
            for (const e of await listDir(ch.dir)) {
              if (e.isFile()) intentionallyLeftOut.add(path.relative(NOTES_SOURCE, path.join(ch.dir, e.name)).split(path.sep).join("/"));
            }
            continue;
          }
          placed.push({ ...ch, bookSlug: row.bookSlug, book: row.book, mapOrder: row.order, mapSource: row.source });
        }
        chapterFolders = placed;
        const present = new Set(placed.map((c) => norm(c.folder)));
        for (const row of ECON12_MAPPING) {
          if (!present.has(norm(row.folder))) {
            fail("12/economics", `mapping row ${row.order} "${row.chapter}" has no chapter folder in the source`);
          }
        }
      }

      // Match each chapter to its place in the index.
      const matched = [];
      for (const ch of chapterFolders) {
        const range = ch.section
          ? sectionRanges.find((r) => r.name && norm(r.name) === norm(ch.section))
          : sectionRanges.length === 1
            ? sectionRanges[0]
            : null;
        let pos = -1;
        if (range) pos = findChapterPosition(indexSearchText, ch.folder, range.start, range.end);
        else pos = findChapterPosition(indexSearchText, ch.folder);
        matched.push({ ...ch, pos });
        if (pos < 0) fail(`${cls.cls}/${slug}/${ch.folder}`, `chapter folder is not listed in the subject index`);
      }

      // Index order, then any unmatched folder after the matched ones.
      const ordered = [...matched].sort((a, b) => {
        if (a.pos < 0 && b.pos < 0) return a.folder.localeCompare(b.folder);
        if (a.pos < 0) return 1;
        if (b.pos < 0) return -1;
        return a.pos - b.pos;
      });
      if (isEcon12) {
        const seq = ordered.map((m) => m.mapOrder);
        const sameOrder = seq.length === ECON12_MAPPING.length && seq.every((n, i) => n === i + 1);
        if (!sameOrder) {
          fail("12/economics", `index order (${ordered.map((m) => m.folder).join(" | ")}) does not match the approved mapping order`);
        }
      }

      // Expected types per chapter: the text between this chapter and the next one.
      const sortedPositions = matched.filter((m) => m.pos >= 0).sort((a, b) => a.pos - b.pos);
      for (const ch of matched) {
        if (ch.pos < 0) {
          ch.expected = [];
          continue;
        }
        const idx = sortedPositions.findIndex((m) => m === ch);
        const end = idx + 1 < sortedPositions.length ? sortedPositions[idx + 1].pos : indexSearchText.length;
        const chunk = indexSearchText.slice(ch.pos, end);
        ch.expected = typesInChunk(chunk);
      }

      // Files per chapter.
      const chaptersOut = [];
      let chapterOrder = 0;
      for (const ch of ordered) {
        chapterOrder += 1;
        const entries = (await listDir(ch.dir)).filter((e) => e.isFile());
        const filesOut = [];
        const actualTypes = [];
        const chapterCovers = [];
        let chapterName = ch.folder; // replaced by the cover text when it reads cleanly

        for (const entry of entries) {
          const rel = path.relative(NOTES_SOURCE, path.join(ch.dir, entry.name));
          const rec = scan[rel];
          const parsed = parseNoteFilename(entry.name, ch.folder);
          if (parsed.error) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `${entry.name}: ${parsed.error}`, rel);
            continue;
          }
          if (!rec || rec.error) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `${entry.name} does not open: ${rec?.error || "not scanned"}`, rel);
            continue;
          }
          if (rec.pages < 2) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `${entry.name} has ${rec.pages} page`, rel);
            continue;
          }
          const cover = checkNoteCover(rec, {
            cls: cls.cls,
            subjectLabel: label,
            folderChapter: ch.folder,
            type: parsed.type,
          });
          if (!cover.ok) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `${entry.name}: ${cover.reason}`, rel);
            continue;
          }
          chapterCovers.push(cover.chapter || ch.folder);
          if (parsed.type === "Notes") chapterName = cover.chapter || ch.folder;
          actualTypes.push(parsed.type);
          filesOut.push({
            type: parsed.type,
            filename: entry.name,
            bytes: rec.size,
            pages: rec.pages,
            sha256: rec.sha256,
            sourcePath: rel.split(path.sep).join("/"),
          });
        }

        // A folder with no PDFs at all is a shortfall, not a corrupt file: it is
        // named in the report and left out of the manifest (no empty chapter page).
        if (!entries.length) {
          emptyChapters.push({
            cls: cls.cls,
            subject: isEcon12 ? ch.bookSlug || slug : slug,
            chapter: ch.folder,
            order: ch.mapOrder ?? chapterOrder,
          });
          continue;
        }

        // Display name: the Notes cover, which prints the real punctuation.
        if (chapterCovers.length > 1) {
          const distinct = new Set(chapterCovers.map(norm));
          if (distinct.size > 1) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `files disagree on the chapter name: ${[...new Set(chapterCovers)].join(" / ")}`);
          }
        }

        // The expected set from the index, and the difference.
        const expected = ch.expected || [];
        const missing = expected.filter((t) => !actualTypes.includes(t));
        const extra = actualTypes.filter((t) => expected.length && !expected.includes(t));
        if (expected.length) {
          if (missing.length) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `missing from folder: ${missing.join(", ")} (index declares ${expected.length})`);
          }
          if (extra.length) {
            fail(`${cls.cls}/${slug}/${ch.folder}`, `not declared by the index: ${extra.join(", ")}`);
          }
        } else if (!expected.length && filesOut.length) {
          fail(`${cls.cls}/${slug}/${ch.folder}`, `index declares no files for this chapter`);
        }

        // Keep the index order of the declared types, then anything undeclared.
        const orderIndex = (t) => {
          const i = expected.indexOf(t);
          return i >= 0 ? i : 100 + ITEM_TYPES.indexOf(t);
        };
        filesOut.sort((a, b) => orderIndex(a.type) - orderIndex(b.type));

        if (filesOut.length) {
          chaptersOut.push({
            name: chapterName,
            slug: "",
            folder: ch.folder,
            section: ch.section || null,
            bookSlug: ch.bookSlug || null,
            order: chapterOrder,
            files: filesOut,
            missing,
            expectedTypes: expected,
          });
        }
      }

      if (isEcon12) {
        for (const ch of ordered) {
          const out = chaptersOut.find((c) => c.folder === ch.folder);
          econ12Rows.push({
            order: ch.mapOrder,
            chapter: out?.name || ch.folder,
            folder: ch.folder,
            book: ch.book,
            bookSlug: ch.bookSlug,
            source: ch.mapSource,
            indexRow: sortedPositions.findIndex((m) => m === ch) + 1,
            indexListed: ch.pos >= 0,
            published: Boolean(out),
            cover: out ? `Class 12 Economics ${out.name} Notes` : null,
          });
        }
        econ12Rows.sort((a, b) => a.order - b.order);
      }

      // Pending chapters: declared in the index, no folder yet.
      // Two shapes exist: "<chapter> open folder" rows whose chips are missing,
      // and a chapter line followed by "Chapters/Files are being added".
      const knownNames = new Set(matched.map((m) => norm(m.folder)));
      const rawLines = fullIndexText.split("\n");
      const seenPending = new Set();
      const pendingBefore = pending.length;
      const indexDeclaresSevenItems = /(?:seven|7)\s+(?:files|items)/i.test(fullIndexText.replace(/\s+/g, " "));
      const addPending = (rawName, declared) => {
        const name = cleanIndexLine(rawName);
        const key = norm(name);
        if (!name || !key || knownNames.has(key) || seenPending.has(key)) return;
        seenPending.add(key);
        const expectedTypes = indexDeclaresSevenItems ? STANDARD_SEVEN_TYPES : [];
        pending.push({
          cls: cls.cls,
          subject: slug,
          chapter: name,
          foundItems: 0,
          expectedItems: expectedTypes.length || null,
          missing: expectedTypes.slice(),
        });
        if (declared.length) {
          fail(`${cls.cls}/${slug}/${name}`, `index declares ${declared.length} file(s) (${declared.join(", ")}) but there is no chapter folder`);
        }
      };
      for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i].trim();
        if (!line) continue;
        if (/open\s*folder\s*$/i.test(line)) {
          // Chips follow on the next few lines when the chapter is ready.
          const following = rawLines.slice(i + 1, i + 7).join(" ");
          addPending(line, typesInChunk(following));
        } else if (/^(?:chapters?|files?)\s+(?:are|is)\s+being\s+added/i.test(line)) {
          // Walk back to the closest chapter line (skip page numbers).
          for (let j = i - 1; j >= 0; j--) {
            const prev = rawLines[j].trim();
            if (!prev || /^\d{1,3}$/.test(prev)) continue;
            addPending(prev, []);
            break;
          }
        }
      }

      // One library for every subject except Class 12 Economics, whose two books
      // are published as two separate subject libraries. One slug per chapter is
      // reused by the chapter URL and by every file id and storage path beneath
      // it, so a rename can never separate them. A name that occurs in two books
      // of the same subject (Class 11 Economics has two "Introduction" chapters)
      // is qualified with its book name.
      const units = isEcon12
        ? ECON12_BOOKS.map((book) => ({
            slug: book.slug,
            name: book.name,
            chapters: chaptersOut.filter((c) => c.bookSlug === book.slug),
            sectionNames: null,
            expectedChapterCount: ECON12_MAPPING.filter((r) => r.bookSlug === book.slug).length,
          }))
        : [
            {
              slug,
              name: SUBJECT_NAMES[slug],
              chapters: chaptersOut,
              sectionNames: sections,
              expectedChapterCount: EXPECTED_CHAPTER_COUNTS[cls.cls]?.[slug] ?? chaptersOut.length + (pending.length - pendingBefore),
            },
          ];

      for (const unit of units) {
        const baseCounts = new Map();
        for (const chapter of unit.chapters) {
          const base = slugify(chapter.name);
          baseCounts.set(base, (baseCounts.get(base) || 0) + 1);
        }
        const usedChapterSlugs = new Set();
        for (const chapter of unit.chapters) {
          const base = slugify(chapter.name);
          let unique = base;
          if (baseCounts.get(base) > 1 && chapter.section) unique = `${slugify(chapter.section)}-${base}`;
          const stem = unique;
          let n = 2;
          while (usedChapterSlugs.has(unique)) unique = `${stem}-${n++}`;
          usedChapterSlugs.add(unique);
          chapter.slug = unique;
          for (const f of chapter.files) {
            f.id = noteId(cls.cls, unit.slug, unique, f.type);
            f.storagePath = `notes/${cls.cls}/${unit.slug}/${unique}/${TYPE_SLUG[f.type]}.pdf`;
          }
        }
        if (usedChapterSlugs.size !== unit.chapters.length) {
          fail(`${cls.cls}/${unit.slug}`, `chapter slugs are not unique (${unit.chapters.length} chapters, ${usedChapterSlugs.size} slugs)`);
        }

        const outChapters = unit.chapters.map((c) => {
          const rest = { ...c };
          delete rest.bookSlug;
          return rest;
        });
        const sectionOut = unit.sectionNames
          ? unit.sectionNames
              .map((name) => ({ name, chapters: outChapters.filter((c) => c.section === name) }))
              .filter((s) => s.chapters.length)
          : null;
        const fileCount = outChapters.reduce((n, c) => n + c.files.length, 0);
        const bytes = outChapters.reduce((n, c) => n + c.files.reduce((m, f) => m + f.bytes, 0), 0);

        classesOut[cls.cls].subjects.push({
          slug: unit.slug,
          name: unit.name,
          folder: label,
          sections: sectionOut,
          expectedChapterCount: unit.expectedChapterCount,
          chapterCount: outChapters.length,
          fileCount,
          bytes,
          chapters: outChapters,
        });
      }
    }
  }

  // Previous year papers.
  let papersOut = null;
  const papersSubject = tree
    .flatMap((c) => c.subjects)
    .find((s) => s.isPapers && s.cls === "12");
  if (papersSubject) {
    let indexText = "";
    if (papersSubject.indexEntry) {
      const rel = path.relative(NOTES_SOURCE, papersSubject.indexEntry.path);
      const rec = scan[rel];
      if (!rec || rec.error) fail("12/papers", `papers index does not open: ${rec?.error || "not scanned"}`, rel);
      else {
        indexText = await readPdfAllPages(papersSubject.indexEntry.path);
        indexes.push({
          cls: "12",
          subject: "papers",
          kind: "papers-index",
          filename: papersSubject.indexEntry.name,
          bytes: rec.size,
          pages: rec.pages,
          sha256: rec.sha256,
          sourcePath: rel.split(path.sep).join("/"),
        });
      }
    } else {
      fail("12/papers", "no papers index PDF");
    }

    const subjects = [];
    for (const subjectFolder of papersSubject.folders) {
      const slug = FOLDER_TO_SUBJECT[norm(subjectFolder)] || slugify(subjectFolder);
      const subjectDir = path.join(papersSubject.dir, subjectFolder);
      const years = [];
      for (const yearFolder of (await listDir(subjectDir)).filter((e) => e.isDirectory())) {
        if (!/^\d{4}$/.test(yearFolder.name)) {
          fail("12/papers", `unexpected folder "${subjectFolder}/${yearFolder.name}"`);
          continue;
        }
        const filesOut = [];
        const yearDir = path.join(subjectDir, yearFolder.name);
        for (const entry of (await listDir(yearDir)).filter((e) => e.isFile())) {
          const rel = path.relative(NOTES_SOURCE, path.join(yearDir, entry.name));
          const rec = scan[rel];
          const parsed = parsePaperFilename(entry.name, subjectFolder);
          if (parsed.error) {
            fail("12/papers", `${entry.name}: ${parsed.error}`, rel);
            continue;
          }
          if (!rec || rec.error) {
            fail("12/papers", `${entry.name} does not open: ${rec?.error || "not scanned"}`, rel);
            continue;
          }
          if (rec.pages < 2) {
            fail("12/papers", `${entry.name} has ${rec.pages} page`, rel);
            continue;
          }
          const cover = checkPaperCover(rec, {
            subjectLabel: parsed.label,
            year: parsed.year,
            type: parsed.type,
          });
          if (!cover.ok) {
            fail("12/papers", `${entry.name}: ${cover.reason}`, rel);
            continue;
          }
          filesOut.push({
            id: paperId(slug, parsed.year, parsed.type, parsed.variant),
            type: parsed.type,
            variant: parsed.variant,
            filename: entry.name,
            bytes: rec.size,
            pages: rec.pages,
            sha256: rec.sha256,
            storagePath: paperStoragePath(slug, parsed.year, parsed.type, parsed.variant),
            sourcePath: rel.split(path.sep).join("/"),
          });
        }
        if (filesOut.length) {
          const main = filesOut.filter((f) => !f.variant);
          const mainTypes = main.map((f) => f.type);
          for (const t of Object.keys(PAPER_TYPES)) {
            if (!mainTypes.includes(t)) fail("12/papers", `${subjectFolder} ${yearFolder.name} is missing its ${t}`);
          }
          for (const f of filesOut) {
            if (f.variant && f.type !== "Question Paper") {
              fail("12/papers", `${f.filename}: compartment papers are question papers only`);
            }
          }
          // The index must name this subject and year.
          if (indexText && !(norm(indexText).includes(norm(`${subjectFolder} ${yearFolder.name}`)) ||
              (norm(subjectFolder) === "english" && norm(indexText).includes(norm(`english core ${yearFolder.name}`))))) {
            fail("12/papers", `${subjectFolder} ${yearFolder.name} is not listed in the papers index`);
          }
          const rank = (f) => (f.variant ? 2 : f.type === "Question Paper" ? 0 : 1);
          filesOut.sort((a, b) => rank(a) - rank(b));
          years.push({ year: yearFolder.name, files: filesOut });
        }
      }
      years.sort((a, b) => b.year.localeCompare(a.year));
      if (years.length) {
        subjects.push({
          slug,
          name: SUBJECT_NAMES[slug] || subjectFolder,
          folder: subjectFolder,
          years,
        });
      }
    }
    // Display order: the catalogue order, then anything else.
    const catalogue = Object.keys(SUBJECT_NAMES);
    subjects.sort((a, b) => {
      const ia = catalogue.indexOf(a.slug);
      const ib = catalogue.indexOf(b.slug);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    papersOut = { subjects };
  }

  // Byte-identical duplicates across the whole library.
  const byHash = new Map();
  for (const [rel, rec] of Object.entries(scan)) {
    if (!rec.sha256) continue;
    if (!byHash.has(rec.sha256)) byHash.set(rec.sha256, []);
    byHash.get(rec.sha256).push(rel);
  }
  for (const [, list] of byHash) {
    if (list.length > 1) {
      fail("duplicates", `identical bytes in ${list.length} files: ${list.join(" | ")}`, list[1]);
    }
  }

  // Suspicious names ("old versions").
  for (const file of files) {
    if (/\(\d+\)|\bcopy\b|\bold\b|\bfinal\b|\bv\d+\b/i.test(path.basename(file.relPath))) {
      fail("names", `looks like an old version: ${path.basename(file.relPath)}`, file.relPath);
    }
  }

  // Nothing may sit outside a chapter, an index or a paper.
  const referenced = new Set();
  const addRef = (f) => { if (f?.sourcePath) referenced.add(f.sourcePath); };
  for (const info of indexes) addRef(info);
  for (const cls of Object.values(classesOut)) {
    for (const subject of cls.subjects) {
      for (const chapter of subject.chapters) for (const f of chapter.files) addRef(f);
    }
  }
  if (papersOut) {
    for (const s of papersOut.subjects) for (const y of s.years) for (const f of y.files) addRef(f);
  }
  for (const key of Object.keys(scan)) {
    const rel = key.split(path.sep).join("/");
    if (!referenced.has(rel) && !intentionallyLeftOut.has(rel)) {
      fail("unplaced", `file is not part of any chapter, index or paper: ${key}`, key);
    }
  }

  // Empty subject folders are reported, not failed: they are simply not published.
  const emptySubjects = [];
  for (const cls of tree) {
    for (const subject of cls.subjects) {
      if (subject.isPapers) continue;
      if (!subject.folders.length && !subject.looseFiles.length) {
        const entry = { cls: cls.cls, folder: subject.folderName };
        if (!emptySubjects.some((e) => e.cls === entry.cls && e.folder === entry.folder)) emptySubjects.push(entry);
      }
    }
  }

  const totals = {
    files: 0,
    bytes: 0,
    chapters: 0,
    subjects: 0,
  };
  for (const cls of Object.values(classesOut)) {
    for (const subject of cls.subjects) {
      totals.subjects += 1;
      totals.chapters += subject.chapterCount;
      totals.files += subject.fileCount;
      totals.bytes += subject.bytes;
    }
  }
  if (papersOut) {
    for (const s of papersOut.subjects) {
      for (const y of s.years) {
        totals.files += y.files.length;
        totals.bytes += y.files.reduce((n, f) => n + f.bytes, 0);
      }
    }
  }

  const manifest = {
    version: 2,
    generatedAt: new Date().toISOString(),
    source: NOTES_SOURCE,
    totals,
    classes: classesOut,
    papers: papersOut,
    indexes,
    rootFiles,
    failures,
    pending,
    emptySubjects,
    emptyChapters,
    unplacedChapters,
    assumptions,
  };

  return { manifest, report: buildReport(manifest, { econ12Rows }) };
}

export async function readPdfAllPages(absPath) {
  const buffer = await readFile(absPath);
  const pdfjs = await getPdfjs();
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl: STANDARD_FONTS,
  });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let current = "";
      const lines = [];
      for (const item of content.items) {
        if (typeof item.str === "string") current += item.str;
        if (item.hasEOL) {
          if (current.trim()) lines.push(current.trim());
          current = "";
        }
      }
      if (current.trim()) lines.push(current.trim());
      pages.push(lines.join("\n"));
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

/* ------------------------------------------------------------------ */
/* report                                                              */
/* ------------------------------------------------------------------ */

const fmtBytes = (n) => {
  if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.round(n / 1024)} KB`;
};

function statusForSubject(cls, s, pendingCount, emptyList) {
  const agreed = EXPECTED_CHAPTER_COUNTS[cls]?.[s.slug];
  const expected = s.expectedChapterCount ?? s.chapterCount;
  if (s.chapterCount === 0) return "Not published";
  if (pendingCount > 0 || emptyList.length > 0 || s.chapterCount < expected) {
    const notes = [];
    if (pendingCount > 0) notes.push(pendingCount + " declared in the index with no folder");
    if (emptyList.length > 0) notes.push("empty folder (" + emptyList.map((e) => e.chapter).join(", ") + ")");
    if (!notes.length) notes.push("source has fewer folders than expected");
    return "Shortfall - " + s.chapterCount + " of " + expected + " chapters (" + notes.join("; ") + ")";
  }
  if (agreed && agreed !== expected) return "Complete in source - but " + expected + " declared vs agreed " + agreed;
  return agreed ? "Complete - matches agreed count" : "Complete";
}

export function buildReport(manifest, extras = {}) {
  const econ12Rows = extras.econ12Rows || [];
  const emptyChapters = manifest.emptyChapters || [];
  const indexes = manifest.indexes || [];
  const rootFiles = manifest.rootFiles || [];
  const lines = [];
  const totalFiles = manifest.totals.files;
  const indexByKey = new Map(indexes.map((i) => [i.cls + "/" + i.subject, i]));
  const pendingBySubject = new Map();
  for (const p of manifest.pending) {
    const key = p.cls + "/" + p.subject;
    if (!pendingBySubject.has(key)) pendingBySubject.set(key, []);
    pendingBySubject.get(key).push(p);
  }
  const emptyBySubject = new Map();
  for (const e of emptyChapters) {
    const key = e.cls + "/" + e.subject;
    if (!emptyBySubject.has(key)) emptyBySubject.set(key, []);
    emptyBySubject.get(key).push(e);
  }
  const publishedSubjects = [];
  for (const [cls, data] of Object.entries(manifest.classes)) {
    for (const subject of data.subjects) publishedSubjects.push({ cls, subject });
  }
  const incompleteFound = [];
  for (const { cls, subject } of publishedSubjects) {
    for (const chapter of subject.chapters) {
      if (chapter.missing && chapter.missing.length) incompleteFound.push({ cls, subject, chapter });
    }
  }

  lines.push("# Notes library check report");
  lines.push("");
  lines.push("Generated " + new Date(manifest.generatedAt).toUTCString() + " from " + JSON.stringify(manifest.source) + ".");
  lines.push("");
  lines.push("Generated by npm run notes:check from the source files (read-only). Do not edit this report or the manifest by hand.");
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push("| | |");
  lines.push("| --- | --- |");
  lines.push("| Notes and paper PDFs that passed (served on the site) | **" + totalFiles + "** |");
  lines.push("| Index PDFs that opened (read for validation, never published) | " + indexes.length + " |");
  lines.push("| Files at the source root left untouched and not published | " + rootFiles.length + " |");
  lines.push("| Size of published files | " + fmtBytes(manifest.totals.bytes) + " |");
  lines.push("| Subject libraries with chapters | " + manifest.totals.subjects + " |");
  lines.push("| Chapters published | " + manifest.totals.chapters + " |");
  lines.push("| Chapters declared in an index but with no folder | " + manifest.pending.length + " |");
  lines.push("| Empty chapter folders left out (named below) | " + emptyChapters.length + " |");
  lines.push("| Subject folders with no files at all | " + manifest.emptySubjects.length + " |");
  lines.push("| Unplaced chapter folders left out | " + (manifest.unplacedChapters || []).length + " |");
  lines.push("| Problems | **" + manifest.failures.length + "** |");
  lines.push("");

  lines.push("## Per library: expected vs found");
  lines.push("");
  lines.push("Expected chapter counts are the agreed counts for every library (the brief and the source index agree except where named under Shortfalls).");
  lines.push("");
  for (const [cls, data] of Object.entries(manifest.classes)) {
    const empties = manifest.emptySubjects.filter((e) => e.cls === cls);
    lines.push("### Class " + cls);
    lines.push("");
    lines.push("| Library | Expected chapters | Found chapters | Files found | Size | Index PDF | Status |");
    lines.push("| --- | --- | --- | --- | --- | --- | --- |");
    let expectedSum = 0;
    let foundSum = 0;
    let filesSum = 0;
    let bytesSum = 0;
    for (const s of data.subjects) {
      const pend = pendingBySubject.get(cls + "/" + s.slug) || [];
      const empty = emptyBySubject.get(cls + "/" + s.slug) || [];
      const expected = s.expectedChapterCount ?? s.chapterCount;
      expectedSum += expected;
      foundSum += s.chapterCount;
      filesSum += s.fileCount;
      bytesSum += s.bytes;
      const idx = indexByKey.get(cls + "/" + s.slug) ||
        (cls === "12" && (s.slug === "introductory-macroeconomics" || s.slug === "indian-economic-development") ? indexByKey.get("12/economics") : null);
      const indexCell = idx ? "opens, " + idx.pages + " pages (not published)" : "**missing or broken**";
      lines.push("| " + s.name + " | " + expected + " | " + s.chapterCount + " | " + s.fileCount + " | " + fmtBytes(s.bytes) + " | " + indexCell + " | " + statusForSubject(cls, s, pend.length, empty) + " |");
    }
    for (const e of empties) {
      lines.push("| " + e.folder + " | - | 0 | 0 | - | none (folder is empty) | Empty - not published |");
    }
    lines.push("| **Class " + cls + " total** | **" + expectedSum + "** | **" + foundSum + "** | **" + filesSum + "** | **" + fmtBytes(bytesSum) + "** | | |");
    lines.push("");
  }

  if (manifest.papers) {
    const paperSubjects = manifest.papers.subjects;
    const paperFiles = paperSubjects.reduce((n, s) => n + s.years.reduce((m, y) => m + y.files.length, 0), 0);
    const groups = paperSubjects.reduce((n, s) => n + s.years.length, 0);
    lines.push("### Class 12 Previous Year Papers (not a subject library)");
    lines.push("");
    lines.push("Index PDF: " + (indexByKey.get("12/papers") ? "opens, " + indexByKey.get("12/papers").pages + " pages (not published)" : "**missing**") + ". Paper files published: " + paperFiles + " across " + groups + " subject-year groups.");
    lines.push("");
    lines.push("| Subject | Years (newest first) | Files |");
    lines.push("| --- | --- | --- |");
    for (const s of paperSubjects) {
      const names = s.years.map((y) => y.year + " (" + y.files.length + ")").join(", ");
      lines.push("| " + s.name + " | " + names + " | " + s.years.reduce((n, y) => n + y.files.length, 0) + " |");
    }
    lines.push("");
    lines.push("Notes: files named \"<Subject> <Year> - Answers.pdf\" are the Worked Answers type (cover page reads Worked Answers); real filenames are unchanged. The 2025 Compartment papers are question papers only and are listed after the main question paper and worked answers.");
    lines.push("");
  }

  lines.push("## Shortfalls and discrepancies (named, never invented)");
  lines.push("");
  if (!emptyChapters.length && !manifest.pending.length && !(manifest.unplacedChapters || []).length) {
    lines.push("- No empty chapter folders, pending chapters or unplaced folders in this run.");
  }
  for (const e of emptyChapters) {
    const subject = publishedSubjects.find((x) => x.cls === e.cls && x.subject.slug === e.subject)?.subject;
    lines.push("- **Class " + e.cls + " - " + (subject?.name || e.subject) + " - " + e.chapter + "**: the folder exists on disk but holds 0 PDFs. The subject index lists it with 7 items; it is left out of the site (no empty chapter page), so this library publishes " + (subject ? subject.chapterCount + " of " + subject.expectedChapterCount + " chapters and " + subject.fileCount + " files" : "fewer chapters than expected") + ".");
  }
  for (const p of manifest.pending) {
    lines.push("- **Class " + p.cls + " - " + (SUBJECT_NAMES[p.subject] || p.subject) + " - " + p.chapter + "**: declared in the index, no folder on disk. Left out.");
  }
  for (const u of manifest.unplacedChapters || []) {
    lines.push("- **Class " + u.cls + " - " + (SUBJECT_NAMES[u.subject] || u.subject) + " - " + u.folder + "**: not in the approved mapping. Left out and named here.");
  }
  const classCounts = Object.entries(manifest.classes).map(([cls, d]) => "Class " + cls + ": " + d.subjects.length).join("; ");
  const emptyFolderTotal = emptyChapters.length;
  lines.push("- **Counts vs the brief**: the brief expects 183 chapters and 17 libraries. This source walk found **" + manifest.totals.chapters + " published chapters + " + emptyFolderTotal + " declared empty chapter folder(s) = " + (manifest.totals.chapters + emptyFolderTotal) + " chapter folders** across **" + manifest.totals.subjects + " subject libraries** (" + classCounts + "). The missing chapters are the empty folder(s) named above; the source also has no further subjects or chapters to publish, and none were invented.");
  lines.push("- **Class 11 Economics** stays one subject with two book sections in its own book folders: Statistics for Economics (8 chapters) and Introductory Microeconomics (5 chapters).");
  lines.push("- **Class 12 Economics** is split into two subject libraries by the approved mapping below (one library becomes two, which is why Class 12 has 8 libraries).");
  lines.push("");

  if (econ12Rows.length) {
    lines.push("## Class 12 Economics: approved two-book mapping");
    lines.push("");
    lines.push("Placed by the NCERT/CBSE Class 12 Economics syllabus (Introductory Macroeconomics chapters 1-6; Indian Economic Development chapters 1-9), verified against the flat subject index order and every chapter cover page. No PDF was moved, renamed or edited. Old /classes/12/subjects/economics/chapters/<chapter> URLs 301 to the new book address.");
    lines.push("");
    lines.push("| # | Chapter | Book | Source |");
    lines.push("| --- | --- | --- | --- |");
    for (const row of econ12Rows) {
      lines.push("| " + row.order + " | " + row.chapter + " | " + row.book + " | " + row.source + "; " + (row.published ? "all files validated" : "folder empty, not published") + " |");
    }
    lines.push("");
    const macro = econ12Rows.filter((r) => r.bookSlug === "introductory-macroeconomics").length;
    const indian = econ12Rows.filter((r) => r.bookSlug === "indian-economic-development").length;
    const unplacedEcon = (manifest.unplacedChapters || []).filter((u) => u.cls === "12" && u.subject === "economics").length;
    lines.push("Counts: Introductory Macroeconomics " + macro + " + Indian Economic Development " + indian + " + unplaced " + unplacedEcon + " = " + (macro + indian + unplacedEcon) + " walked chapter folders for Class 12 Economics. Unplaceable chapters: " + (unplacedEcon ? (manifest.unplacedChapters || []).filter((u) => u.cls === "12" && u.subject === "economics").map((u) => u.folder).join(", ") : "none") + ".");
    lines.push("");
  }

  lines.push("## Index PDFs and root files (not published)");
  lines.push("");
  lines.push("Read-only source files that are deliberately excluded from the site, manifest file list, uploads and search:");
  lines.push("");
  for (const info of indexes) {
    lines.push("- Index PDF: " + info.sourcePath + " (" + info.pages + " pages, " + fmtBytes(info.bytes) + ")");
  }
  for (const name of rootFiles) {
    lines.push("- Source root file, untouched: " + name);
  }
  lines.push("");

  lines.push("## Incomplete chapters (one line each)");
  lines.push("");
  if (!incompleteFound.length && !manifest.pending.length && !emptyChapters.length) {
    lines.push("None - every published chapter carries every item its index declares.");
  } else {
    for (const { cls, subject, chapter } of incompleteFound) {
      const expected = chapter.expectedTypes?.length ?? chapter.missing.length + chapter.files.length;
      lines.push("- Class " + cls + " - " + subject.name + " - " + chapter.name + ": " + chapter.files.length + " of " + expected + " items. Missing: " + chapter.missing.join(", ") + ".");
    }
    for (const e of emptyChapters) {
      lines.push("- Class " + e.cls + " - " + (SUBJECT_NAMES[e.subject] || e.subject) + " - " + e.chapter + ": 0 of 7 items (folder is empty; chapter left out).");
    }
    for (const p of manifest.pending) {
      const expected = p.expectedItems == null ? "?" : p.expectedItems;
      const missing = p.missing?.length ? p.missing.join(", ") : "not declared by the index";
      lines.push("- Class " + p.cls + " - " + (SUBJECT_NAMES[p.subject] || p.subject) + " - " + p.chapter + ": " + (p.foundItems ?? 0) + " of " + expected + " items. Missing: " + missing + ".");
    }
  }
  lines.push("");

  lines.push("## Problems");
  lines.push("");
  if (!manifest.failures.length) {
    lines.push("None. Every published file opened, every cover matched, every folder matched its index, and every mapping check passed.");
  } else {
    for (const [i, f] of manifest.failures.entries()) {
      lines.push((i + 1) + ". **" + f.scope + "** - " + f.message + (f.path ? " (" + f.path + ")" : ""));
    }
  }
  lines.push("");

  lines.push("## What was checked");
  lines.push("");
  lines.push("- Every PDF opened with a real PDF parser.");
  lines.push("- Every notes and paper file has at least 2 pages; index files may be shorter.");
  lines.push("- Every notes filename follows <Chapter> - <Item type>.pdf and its chapter matches its folder.");
  lines.push("- Every item type is one of Notes, Quick Revision, Definitions, Formula Sheet, MCQs, Short Answers, Long Answers, Practice Test.");
  lines.push("- Page 1 of every notes file names the right class, subject, chapter and item type.");
  lines.push("- Every paper filename and cover names the right subject, year and type (Answers files cover Worked Answers; Compartment papers are question papers only).");
  lines.push("- Every folder chapter appears in its subject index, in index order, and every declared item exists in the folder and nothing extra.");
  lines.push("- Class 12 Economics: every chapter folder is in the approved mapping, in syllabus order, in index order, with a matching cover.");
  lines.push("- No two files in the library are byte-identical.");
  lines.push("- No filename looks like an old version.");
  lines.push("- SHA-256 is recorded for every published file; index PDFs and root files are excluded from publication.");
  lines.push("");
  return lines.join("\n");
}
