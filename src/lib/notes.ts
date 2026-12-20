// Server-side access to the generated notes manifest. Every class, subject,
// chapter, file, paper and description shown on the site comes from here — the
// manifest is the single source of truth. Nothing in this module is invented.
import manifestJson from "../../data/notes-manifest.json";
import descriptionsJson from "../../data/notes-descriptions.json";
import thumbDimsJson from "../../data/notes-thumb-dims.json";
import type { ClassLevel } from "./types";

export interface ManifestFile {
  type: string;
  filename: string;
  bytes: number;
  pages: number;
  sha256: string;
  sourcePath: string;
  id: string;
  storagePath: string;
}

export interface ManifestChapter {
  name: string;
  slug: string;
  folder: string;
  section: string | null;
  order: number;
  files: ManifestFile[];
  missing: string[];
  expectedTypes: string[];
}

export interface ManifestSection {
  name: string;
  chapters: ManifestChapter[];
}

export interface ManifestSubject {
  slug: string;
  name: string;
  folder: string;
  index: ManifestFile | null;
  sections: ManifestSection[] | null;
  expectedChapterCount: number | null;
  chapterCount: number;
  fileCount: number;
  bytes: number;
  chapters: ManifestChapter[];
}

export interface ManifestPaperYear {
  year: string;
  files: ManifestFile[];
}

export interface ManifestPaperSubject {
  slug: string;
  name: string;
  folder: string;
  years: ManifestPaperYear[];
}

export interface Manifest {
  version: number;
  generatedAt: string;
  totals: { files: number; bytes: number; chapters: number; subjects: number };
  classes: Record<"11" | "12", { subjects: ManifestSubject[] }>;
  papers: { index: ManifestFile | null; subjects: ManifestPaperSubject[] };
  pending: { cls: string; subject: string; chapter: string; expectedItems: number; missing: string[] }[];
  emptySubjects: { cls: string; folder: string }[];
}

export const manifest = manifestJson as unknown as Manifest;

export const STANDARD_FILE_TYPES = [
  "Notes",
  "Quick Revision",
  "Definitions",
  "Formula Sheet",
  "MCQs",
  "Short Answers",
  "Long Answers",
  "Practice Test",
] as const;

export const CLASS_LEVELS: ClassLevel[] = ["11", "12"];

export function isClassLevel(value: string): value is ClassLevel {
  return value === "11" || value === "12";
}

export interface ClassSummary {
  cls: ClassLevel;
  subjects: ManifestSubject[];
  catalogueOnly: { name: string }[];
  chapterCount: number;
  fileCount: number;
  bytes: number;
}

const classCache = new Map<string, ClassSummary | null>();

export function getClass(cls: string): ClassSummary | null {
  if (!isClassLevel(cls)) return null;
  if (classCache.has(cls)) return classCache.get(cls) ?? null;
  const subjects = manifest.classes[cls].subjects.filter((s) => s.chapters.length > 0 && s.chapterCount > 0);
  const catalogueOnly = manifest.emptySubjects
    .filter((e) => e.cls === cls)
    .map((e) => ({ name: e.folder }));
  const summary: ClassSummary = {
    cls,
    subjects,
    catalogueOnly,
    chapterCount: subjects.reduce((n, s) => n + s.chapters.length, 0),
    fileCount: subjects.reduce((n, s) => n + s.fileCount, 0),
    bytes: subjects.reduce((n, s) => n + s.bytes, 0),
  };
  classCache.set(cls, summary);
  return summary;
}

export interface SubjectLookup {
  cls: ClassLevel;
  subject: ManifestSubject;
}

export function getSubject(cls: string, slug: string): SubjectLookup | null {
  const summary = getClass(cls);
  if (!summary) return null;
  const subject = summary.subjects.find((s) => s.slug === slug);
  if (!subject) return null;
  return { cls: summary.cls, subject };
}

/** Chapters in index order, grouped by the book (section) they sit under. Only Class 11 Economics has sections. */
export function subjectSections(subject: ManifestSubject): ManifestSection[] {
  if (subject.sections && subject.sections.length > 0) {
    return subject.sections.map((sec) => ({
      name: sec.name,
      chapters: sec.chapters.slice().sort((a, b) => a.order - b.order),
    }));
  }
  return [{ name: "", chapters: subject.chapters.slice().sort((a, b) => a.order - b.order) }];
}

export function isPartialSubject(subject: ManifestSubject): boolean {
  return typeof subject.expectedChapterCount === "number" && subject.expectedChapterCount > 0 && subject.chapterCount < subject.expectedChapterCount;
}

export interface ChapterLookup {
  cls: ClassLevel;
  subject: ManifestSubject;
  chapter: ManifestChapter;
  book: string | null;
  chapterIndex: number;
}

export function getChapter(cls: string, slug: string, chapterSlug: string): ChapterLookup | null {
  const found = getSubject(cls, slug);
  if (!found) return null;
  const { subject } = found;
  // Only Class 11 Economics carries a book level on disk (manifest sections).
  const ordered = subjectSections(subject).flatMap((sec) => sec.chapters.map((c) => ({ chapter: c, book: sec.name || null })));
  const index = ordered.findIndex((entry) => entry.chapter.slug === chapterSlug);
  if (index < 0) return null;
  const entry = ordered[index];
  if (!entry.chapter.files || entry.chapter.files.length === 0) return null;
  return { cls: found.cls, subject, chapter: entry.chapter, book: entry.book, chapterIndex: index };
}

export function chapterDescription(cls: string, subject: string, chapter: string): string {
  const key = `${cls}/${subject}/${chapter}`;
  const entry = (descriptionsJson as Record<string, { text?: string }>)[key];
  return entry?.text?.trim() || "";
}

export function filesForType(chapter: ManifestChapter, type: string): ManifestFile[] {
  return chapter.files.filter((f) => f.type === type);
}

/** Types that actually exist in a chapter, in the standard order. Tabs are built only from these. */
export function chapterTypes(chapter: ManifestChapter): string[] {
  const present = new Set(chapter.files.map((f) => f.type));
  const standard = STANDARD_FILE_TYPES.filter((t) => present.has(t));
  const extra = chapter.files.map((f) => f.type).filter((t, i, arr) => !STANDARD_FILE_TYPES.includes(t as (typeof STANDARD_FILE_TYPES)[number]) && arr.indexOf(t) === i);
  return [...standard, ...extra];
}

export function missingTypes(chapter: ManifestChapter): string[] {
  if (chapter.missing && chapter.missing.length > 0) return chapter.missing;
  const present = new Set(chapter.files.map((f) => f.type));
  return (chapter.expectedTypes || []).filter((t) => !present.has(t));
}

/* ---------------- papers (Class 12 only) ---------------- */

export function getPapers(): { index: ManifestFile | null; subjects: ManifestPaperSubject[] } {
  return {
    index: manifest.papers?.index ?? null,
    subjects: (manifest.papers?.subjects || [])
      .filter((s) => s.years.length > 0)
      .map((s) => ({
        ...s,
        years: s.years
          .slice()
          .sort((a, b) => Number(b.year) - Number(a.year))
          .map((y) => ({ ...y, files: y.files.slice() })),
      })),
  };
}

export function getPaperSubject(cls: string, slug: string): ManifestPaperSubject | null {
  if (cls !== "12") return null;
  return getPapers().subjects.find((s) => s.slug === slug) ?? null;
}

/* ---------------- flat file lookup for the download route ---------------- */

export type FileGroup = "library" | "index" | "paper";

export interface LocatedFile {
  file: ManifestFile;
  group: FileGroup;
  cls: string;
  subjectName: string;
  chapterName: string | null;
}

let fileMap: Map<string, LocatedFile> | null = null;

function buildFileMap(): Map<string, LocatedFile> {
  const map = new Map<string, LocatedFile>();
  if (!fileMap) {
    for (const cls of CLASS_LEVELS) {
      for (const subject of manifest.classes[cls].subjects) {
        if (subject.index) {
          map.set(subject.index.id, { file: subject.index, group: "index", cls, subjectName: subject.name, chapterName: null });
        }
        for (const chapter of subject.chapters) {
          for (const file of chapter.files) {
            if (!map.has(file.id)) {
              map.set(file.id, { file, group: "library", cls, subjectName: subject.name, chapterName: chapter.name });
            }
          }
        }
      }
    }
    if (manifest.papers?.index) {
      map.set(manifest.papers.index.id, { file: manifest.papers.index, group: "index", cls: "12", subjectName: "Previous Year Papers", chapterName: null });
    }
    for (const subject of manifest.papers?.subjects || []) {
      for (const year of subject.years) {
        for (const file of year.files) {
          if (!map.has(file.id)) {
            map.set(file.id, { file, group: "paper", cls: "12", subjectName: subject.name, chapterName: `Previous Year Papers ${year.year}` });
          }
        }
      }
    }
    fileMap = map;
  }
  return fileMap;
}

export function getFileById(id: string): LocatedFile | null {
  return buildFileMap().get(id) ?? null;
}

/* ---------------- thumbnails ---------------- */

const thumbDims = thumbDimsJson as Record<string, { w: number; h: number }>;

export function getThumbDims(id: string): { w: number; h: number } | null {
  const d = thumbDims[id];
  return d && d.w > 0 && d.h > 0 ? d : null;
}
