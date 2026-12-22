// Server-side access to the generated notes manifest. Every class, subject,
// chapter, file, paper and description shown on the site comes from here: the
// manifest is the single source of truth. Nothing in this module is invented.
import manifestJson from "../../data/notes-manifest.json";
import descriptionsJson from "../../data/notes-descriptions.json";
import type { ClassLevel } from "./types";

export interface ManifestFile {
  type: string;
  variant?: string | null;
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

export interface ManifestIndex {
  cls: string;
  subject: string;
  kind: string;
  filename: string;
  bytes: number;
  pages: number;
  sha256: string;
  sourcePath: string;
}

export interface ManifestEmptyChapter {
  cls: string;
  subject: string;
  chapter: string;
  order: number;
}

export interface Manifest {
  version: number;
  generatedAt: string;
  totals: { files: number; bytes: number; chapters: number; subjects: number };
  classes: Record<"11" | "12", { subjects: ManifestSubject[] }>;
  papers: { subjects: ManifestPaperSubject[] };
  indexes: ManifestIndex[];
  rootFiles: { filename: string; bytes: number }[];
  failures: unknown[];
  pending: unknown[];
  emptySubjects: { cls: string; folder: string }[];
  emptyChapters: ManifestEmptyChapter[];
  unplacedChapters: unknown[];
  assumptions: unknown[];
}

export const manifest = manifestJson as unknown as Manifest;

export const CLASS_LEVELS: ClassLevel[] = ["11", "12"];

export function isClassLevel(value: string): value is ClassLevel {
  return value === "11" || value === "12";
}

export interface ClassSummary {
  cls: ClassLevel;
  subjects: ManifestSubject[];
  chapterCount: number;
  fileCount: number;
  bytes: number;
}

const classCache = new Map<string, ClassSummary | null>();

export function getClass(cls: string): ClassSummary | null {
  if (!isClassLevel(cls)) return null;
  if (classCache.has(cls)) return classCache.get(cls) ?? null;
  const subjects = manifest.classes[cls].subjects.filter((s) => s.chapters.length > 0 && s.chapterCount > 0);
  const summary: ClassSummary = {
    cls,
    subjects,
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

/* ---------------- papers (Class 12 only) ---------------- */

export function getPapers(): { subjects: ManifestPaperSubject[] } {
  return {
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

export type FileGroup = "library" | "paper";

export interface LocatedFile {
  file: ManifestFile;
  group: FileGroup;
  cls: string;
  subjectName: string;
  chapterName: string | null;
}

let fileMap: Map<string, LocatedFile> | null = null;

function buildFileMap(): Map<string, LocatedFile> {
  if (!fileMap) {
    fileMap = new Map<string, LocatedFile>();
    for (const cls of CLASS_LEVELS) {
      for (const subject of manifest.classes[cls].subjects) {
        for (const chapter of subject.chapters) {
          for (const file of chapter.files) {
            if (!fileMap.has(file.id)) {
              fileMap.set(file.id, { file, group: "library", cls, subjectName: subject.name, chapterName: chapter.name });
            }
          }
        }
      }
    }
    for (const subject of manifest.papers?.subjects || []) {
      for (const year of subject.years) {
        for (const file of year.files) {
          if (!fileMap.has(file.id)) {
            fileMap.set(file.id, { file, group: "paper", cls: "12", subjectName: subject.name, chapterName: `PYQs ${year.year}` });
          }
        }
      }
    }
  }
  return fileMap;
}

/** Only served library and paper files resolve. Index PDFs and root files are never published. */
export function getFileById(id: string): LocatedFile | null {
  return buildFileMap().get(id) ?? null;
}
