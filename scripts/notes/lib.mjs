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
  process.env.NOTES_SOURCE || "C:\\Users\\lucki\\AppData\\Local\\Temp\\opencode\\cs-notes-source";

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
};

/**
 * Economics is the one subject with two books. Class 11 folders already say which
 * book a chapter belongs to; Class 12 is flat, so the boundary is declared here.
 * The boundary is the first chapter of the second book.
 */
export const ECONOMICS_SECTIONS = {
  "11": ["Statistics for Economics", "Introductory Microeconomics"],
  "12": ["Introductory Macroeconomics", "Indian Economic Development"],
};
export const SECTION_BOUNDARY = {
  "12": "Indian Economy on the Eve of Independence",
};

const PAPER_TYPES = { "Question Paper": "question-paper", "Worked Answers": "worked-answers" };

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
  for (const type of Object.keys(PAPER_TYPES)) {
    const suffix = ` - ${type}`;
    if (base.endsWith(suffix)) {
      const head = base.slice(0, -suffix.length);
      const m = /^(.*)\s+(\d{4})$/.exec(head);
      if (!m) return { error: `expected "<subject> <year> - ${type}"`, type };
      const label = m[1].trim();
      const year = m[2];
      if (norm(label) !== norm(folderSubject) && !(norm(label) === "english core" && norm(folderSubject) === "english")) {
        return { error: `filename subject "${label}" does not match folder "${folderSubject}"`, type };
      }
      return { label, year, type };
    }
  }
  return { error: `filename does not end in Question Paper or Worked Answers` };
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
  const expected = norm(`Class 12 ${subjectLabel} ${year} ${type}`);
  if (norm(cover) === expected) return { ok: true };
  const n = norm(cover);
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
export function paperId(subjectSlug, year, type) {
  return `c12-papers-${subjectSlug}-${year}-${PAPER_TYPES[type]}`;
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

  const failures = [];
  const pending = [];
  const emptySubjectsEarly = [];
  const assumptions = [];
  let usedEconomics12Boundary = false;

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

      // Index facts.
      let indexRecord = null;
      let indexOut = null;
      if (subject.indexEntry) {
        const rel = path.relative(NOTES_SOURCE, subject.indexEntry.path);
        const rec = scan[rel];
        if (!rec || rec.error) {
          fail(`${cls.cls}/${slug}`, `index does not open: ${rec?.error || "not scanned"}`, rel);
        } else {
          indexRecord = rec;
          indexOut = {
            id: indexId(cls.cls, slug),
            filename: subject.indexEntry.name,
            bytes: rec.size,
            pages: rec.pages,
            sha256: rec.sha256,
            storagePath: `notes/${cls.cls}/${slug}/00-index.pdf`,
            sourcePath: rel.split(path.sep).join("/"),
          };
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

      const sections = ECONOMICS_SECTIONS[cls.cls] && slug === "economics" ? ECONOMICS_SECTIONS[cls.cls] : null;
      const sectionRanges = indexSections(indexSearchText, sections);

      // Folders -> chapters. Economics 11 has one folder level for the book.
      const chapterFolders = [];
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
            order: chapterOrder,
            files: filesOut,
            missing,
            expectedTypes: expected,
          });
        }
      }

      // Class 12 Economics prints a flat index; apply the declared book boundary.
      // This runs before slugs because a slug can depend on the book name.
      if (sections && cls.cls === "12" && slug === "economics") {
        const boundary = SECTION_BOUNDARY["12"];
        let current = sections[0];
        for (const chapter of chaptersOut) {
          if (norm(chapter.name) === norm(boundary)) current = sections[1];
          chapter.section = current;
        }
        usedEconomics12Boundary = true;
      }

      // One slug per chapter, reused by the chapter URL and by every file id and
      // storage path beneath it, so a rename can never separate them. A name
      // that occurs in two books of the same subject (Economics has two
      // "Introduction" chapters) is qualified with its book name.
      const baseCounts = new Map();
      for (const chapter of chaptersOut) {
        const base = slugify(chapter.name);
        baseCounts.set(base, (baseCounts.get(base) || 0) + 1);
      }
      const usedChapterSlugs = new Set();
      for (const chapter of chaptersOut) {
        const base = slugify(chapter.name);
        let unique = base;
        if (baseCounts.get(base) > 1 && chapter.section) unique = `${slugify(chapter.section)}-${base}`;
        const stem = unique;
        let n = 2;
        while (usedChapterSlugs.has(unique)) unique = `${stem}-${n++}`;
        usedChapterSlugs.add(unique);
        chapter.slug = unique;
        for (const f of chapter.files) {
          f.id = noteId(cls.cls, slug, unique, f.type);
          f.storagePath = `notes/${cls.cls}/${slug}/${unique}/${TYPE_SLUG[f.type]}.pdf`;
        }
      }
      if (usedChapterSlugs.size !== chaptersOut.length) {
        fail(`${cls.cls}/${slug}`, `chapter slugs are not unique (${chaptersOut.length} chapters, ${usedChapterSlugs.size} slugs)`);
      }

      // Pending chapters: declared in the index, no folder yet.
      // Two shapes exist: "<chapter> open folder" rows whose chips are missing,
      // and a chapter line followed by "Chapters/Files are being added".
      const knownNames = new Set(matched.map((m) => norm(m.folder)));
      const rawLines = fullIndexText.split("\n");
      const seenPending = new Set();
      const addPending = (rawName, declared) => {
        const name = cleanIndexLine(rawName);
        const key = norm(name);
        if (!name || !key || knownNames.has(key) || seenPending.has(key)) return;
        seenPending.add(key);
        pending.push({ cls: cls.cls, subject: slug, chapter: name });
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

      const fileCount = chaptersOut.reduce((n, c) => n + c.files.length, 0);
      const bytes = chaptersOut.reduce((n, c) => n + c.files.reduce((m, f) => m + f.bytes, 0), 0);

      const sectionOut = sections
        ? sections.map((name) => ({
            name,
            chapters: chaptersOut.filter((c) => c.section === name),
          })).filter((s) => s.chapters.length)
        : null;

      classesOut[cls.cls].subjects.push({
        slug,
        name: SUBJECT_NAMES[slug],
        folder: label,
        index: indexOut,
        sections: sectionOut,
        chapterCount: chaptersOut.length,
        fileCount,
        bytes,
        chapters: chaptersOut,
      });
    }
  }

  // Previous year papers.
  let papersOut = null;
  const papersSubject = tree
    .flatMap((c) => c.subjects)
    .find((s) => s.isPapers && s.cls === "12");
  if (papersSubject) {
    let indexOut = null;
    let indexText = "";
    if (papersSubject.indexEntry) {
      const rel = path.relative(NOTES_SOURCE, papersSubject.indexEntry.path);
      const rec = scan[rel];
      if (!rec || rec.error) fail("12/papers", `papers index does not open: ${rec?.error || "not scanned"}`, rel);
      else {
        indexText = await readPdfAllPages(papersSubject.indexEntry.path);
        indexOut = {
          id: "c12-papers-index",
          filename: papersSubject.indexEntry.name,
          bytes: rec.size,
          pages: rec.pages,
          sha256: rec.sha256,
          storagePath: "notes/12/papers/00-index.pdf",
          sourcePath: rel.split(path.sep).join("/"),
        };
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
            id: paperId(slug, parsed.year, parsed.type),
            type: parsed.type,
            filename: entry.name,
            bytes: rec.size,
            pages: rec.pages,
            sha256: rec.sha256,
            storagePath: `notes/12/papers/${slug}/${parsed.year}/${PAPER_TYPES[parsed.type]}.pdf`,
            sourcePath: rel.split(path.sep).join("/"),
          });
        }
        if (filesOut.length) {
          const types = filesOut.map((f) => f.type);
          for (const t of Object.keys(PAPER_TYPES)) {
            if (!types.includes(t)) fail("12/papers", `${subjectFolder} ${yearFolder.name} is missing its ${t}`);
          }
          // The index must name this subject and year.
          if (indexText && !(norm(indexText).includes(norm(`${subjectFolder} ${yearFolder.name}`)) ||
              (norm(subjectFolder) === "english" && norm(indexText).includes(norm(`english core ${yearFolder.name}`))))) {
            fail("12/papers", `${subjectFolder} ${yearFolder.name} is not listed in the papers index`);
          }
          filesOut.sort((a, b) => (a.type === "Question Paper" ? -1 : 1) - (b.type === "Question Paper" ? -1 : 1));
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
    papersOut = { index: indexOut, subjects };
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
  for (const cls of Object.values(classesOut)) {
    for (const subject of cls.subjects) {
      addRef(subject.index);
      for (const chapter of subject.chapters) for (const f of chapter.files) addRef(f);
    }
  }
  if (papersOut) {
    addRef(papersOut.index);
    for (const s of papersOut.subjects) for (const y of s.years) for (const f of y.files) addRef(f);
  }
  for (const key of Object.keys(scan)) {
    if (!referenced.has(key.split(path.sep).join("/"))) {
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

  if (usedEconomics12Boundary) {
    assumptions.push(
      "Class 12 Economics is grouped into Introductory Macroeconomics and Indian Economic Development using the declared boundary chapter \"Indian Economy on the Eve of Independence\"; the index PDF itself is flat.",
    );
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: NOTES_SOURCE,
    totals,
    classes: classesOut,
    papers: papersOut,
    failures,
    pending,
    emptySubjects,
    assumptions,
  };

  return { manifest, report: buildReport(manifest) };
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

export function buildReport(manifest) {
  const lines = [];
  const totalFiles = manifest.totals.files;
  const indexCount =
    Object.values(manifest.classes).reduce((n, c) => n + c.subjects.filter((s) => s.index).length, 0) +
    (manifest.papers?.index ? 1 : 0);
  lines.push("# Notes library check report");
  lines.push("");
  lines.push(`Generated ${new Date(manifest.generatedAt).toUTCString()} from \`${manifest.source}\`.`);
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push("| | |");
  lines.push("| --- | --- |");
  lines.push(`| Notes and paper PDFs that passed | **${totalFiles}** |`);
  lines.push(`| Index PDFs that opened | ${indexCount} |`);
  lines.push(`| Total PDFs in the source | ${totalFiles + indexCount} |`);
  lines.push(`| Size of published files | ${fmtBytes(manifest.totals.bytes)} |`);
  lines.push(`| Subjects | ${manifest.totals.subjects} |`);
  lines.push(`| Chapters | ${manifest.totals.chapters} |`);
  lines.push(`| Problems | **${manifest.failures.length}** |`);
  lines.push(`| Chapters declared but not written yet | ${manifest.pending.length} |`);
  lines.push("");

  lines.push("## Per subject");
  lines.push("");
  for (const [cls, data] of Object.entries(manifest.classes)) {
    lines.push(`### Class ${cls}`);
    lines.push("");
    lines.push("| Subject | Index | Chapters | Files | Size |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const s of data.subjects) {
      const index = s.index ? `opens, ${s.index.pages} pages` : "**missing or broken**";
      lines.push(`| ${s.name} | ${index} | ${s.chapterCount} | ${s.fileCount} | ${fmtBytes(s.bytes)} |`);
    }
    lines.push("");
  }

  if (manifest.papers) {
    lines.push("### Class 12 Previous Year Papers");
    lines.push("");
    lines.push("| Subject | Years | Files |");
    lines.push("| --- | --- | --- |");
    for (const s of manifest.papers.subjects) {
      lines.push(`| ${s.name} | ${s.years.map((y) => y.year).join(", ")} | ${s.years.reduce((n, y) => n + y.files.length, 0)} |`);
    }
    lines.push("");
  }

  lines.push("## Problems");
  lines.push("");
  if (!manifest.failures.length) {
    lines.push("None. Every file opened, every cover matched, every folder matched its index.");
  } else {
    for (const [i, f] of manifest.failures.entries()) {
      lines.push(`${i + 1}. **${f.scope}** — ${f.message}${f.path ? ` (\`${f.path}\`)` : ""}`);
    }
  }
  lines.push("");

  if (manifest.pending.length) {
    lines.push("## Chapters the index says are still being written");
    lines.push("");
    for (const p of manifest.pending) {
      lines.push(`- Class ${p.cls} · ${SUBJECT_NAMES[p.subject] || p.subject} · ${p.chapter}`);
    }
    lines.push("");
  }

  if (manifest.emptySubjects.length) {
    lines.push("## Subject folders with no files");
    lines.push("");
    for (const e of manifest.emptySubjects) lines.push(`- Class ${e.cls} · ${e.folder}`);
    lines.push("");
  }

  if (manifest.assumptions.length) {
    lines.push("## Assumptions");
    lines.push("");
    for (const a of manifest.assumptions) lines.push(`- ${a}`);
    lines.push("");
  }

  lines.push("## What was checked");
  lines.push("");
  lines.push("- Every PDF opened with a real PDF parser.");
  lines.push("- Every notes and paper file has at least 2 pages; index files may be shorter.");
  lines.push("- Every filename follows `<Chapter> - <Item type>.pdf` and its chapter matches its folder.");
  lines.push("- Every item type is one of Notes, Quick Revision, Definitions, Formula Sheet, MCQs, Short Answers, Long Answers, Practice Test.");
  lines.push("- Page 1 of every file names the right class, subject, chapter and item type.");
  lines.push("- Every folder chapter appears in its subject index, in index order.");
  lines.push("- Every file the index declares exists in the folder, and nothing extra.");
  lines.push("- No two files in the library are byte-identical.");
  lines.push("- No filename looks like an old version.");
  lines.push("- SHA-256 is recorded for every published file.");
  lines.push("");
  return lines.join("\n");
}
