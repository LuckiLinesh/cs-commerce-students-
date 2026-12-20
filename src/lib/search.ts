// Pure client-side search over the static index (/notes-search-index.json).
// Matching is plain case-insensitive substring matching on REAL names only:
// chapter name, subject name, file name and file type. Nothing is expanded or
// abbreviated, so "brs" never matches "Bank Reconciliation Statement".

export interface IndexFile {
  id: string;
  type: string;
  filename: string;
  bytes: number;
  pages: number;
}

export interface IndexChapter {
  id: string;
  slug: string;
  cls: string;
  subject: string;
  subjectName: string;
  name: string;
  book: string | null;
  description: string;
  files: IndexFile[];
  missing: string[];
  expected: number;
}

export interface IndexSubject {
  slug: string;
  name: string;
  cls: string;
  chapters: number;
  files: number;
}

export interface NotesSearchIndex {
  version: number;
  generatedAt: string;
  subjects: IndexSubject[];
  fileTypes: string[];
  chapters: IndexChapter[];
}

export interface SearchFilters {
  cls: string | null;
  subject: string | null;
  type: string | null;
  chapter: string | null;
}

export const EMPTY_FILTERS: SearchFilters = { cls: null, subject: null, type: null, chapter: null };

export interface SearchResult {
  chapter: IndexChapter;
  files: IndexFile[];
  /** 0 = the chapter or subject name matched (or no query); 1 = only file names matched. */
  rank: number;
}

export interface ChapterFacetOption {
  id: string;
  label: string;
  cls: string;
  subjectName: string;
  count: number;
}

export interface SearchOutput {
  terms: string[];
  total: number;
  results: SearchResult[];
  facets: {
    class: Record<string, number>;
    subject: Record<string, number>;
    fileType: Record<string, number>;
    chapter: Record<string, number>;
  };
  chapterOptions: ChapterFacetOption[];
}

export function normalizeText(value: string): string {
  return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function queryTerms(query: string): string[] {
  return normalizeText(query).split(" ").filter(Boolean);
}

export function hasActiveFilters(filters: SearchFilters): boolean {
  return Boolean(filters.cls || filters.subject || filters.type || filters.chapter);
}

function headerMatches(chapter: IndexChapter, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const header = normalizeText(`${chapter.name} ${chapter.subjectName}`);
  return terms.every((t) => header.includes(t));
}

/** Files that match the query within this chapter, or null if the chapter does not match. */
function matchChapter(chapter: IndexChapter, terms: string[]): { files: IndexFile[]; rank: number } | null {
  if (terms.length === 0) return { files: chapter.files, rank: 0 };
  if (headerMatches(chapter, terms)) return { files: chapter.files, rank: 0 };
  const header = normalizeText(`${chapter.name} ${chapter.subjectName}`);
  const remaining = terms.filter((t) => !header.includes(t));
  const files = chapter.files.filter((f) => {
    const text = normalizeText(`${f.filename} ${f.type}`);
    return remaining.every((t) => text.includes(t));
  });
  if (files.length === 0) return null;
  return { files, rank: 1 };
}

function passesFilters(
  chapter: IndexChapter,
  files: IndexFile[],
  filters: SearchFilters,
  ignore?: keyof SearchFilters,
): IndexFile[] | null {
  if (ignore !== "cls" && filters.cls && chapter.cls !== filters.cls) return null;
  if (ignore !== "subject" && filters.subject && chapter.subject !== filters.subject) return null;
  let out = files;
  if (ignore !== "type" && filters.type) {
    out = out.filter((f) => f.type === filters.type);
    if (out.length === 0) return null;
  }
  if (ignore !== "chapter" && filters.chapter && chapter.id !== filters.chapter) return null;
  return out;
}

export function searchNotes(index: NotesSearchIndex, query: string, filters: SearchFilters = EMPTY_FILTERS): SearchOutput {
  const terms = queryTerms(query);
  const matched: { chapter: IndexChapter; files: IndexFile[]; rank: number; order: number }[] = [];
  index.chapters.forEach((chapter, order) => {
    const m = matchChapter(chapter, terms);
    if (!m) return;
    const files = passesFilters(chapter, m.files, filters);
    if (!files) return;
    matched.push({ chapter, files, rank: m.rank, order });
  });
  matched.sort((a, b) => a.rank - b.rank || a.order - b.order);

  const classFacet: Record<string, number> = {};
  const subjectFacet: Record<string, number> = {};
  const typeFacet: Record<string, number> = {};
  const chapterFacet: Record<string, number> = {};
  const chapterOptions: ChapterFacetOption[] = [];

  for (const chapter of index.chapters) {
    const m = matchChapter(chapter, terms);
    if (!m) continue;
    // Class facet: counts with every other facet applied.
    const forClass = passesFilters(chapter, m.files, filters, "cls");
    if (forClass) classFacet[chapter.cls] = (classFacet[chapter.cls] || 0) + 1;
    // Subject facet.
    const forSubject = passesFilters(chapter, m.files, filters, "subject");
    if (forSubject) subjectFacet[chapter.subject] = (subjectFacet[chapter.subject] || 0) + 1;
    // File type facet.
    for (const type of new Set(m.files.map((f) => f.type))) {
      const forType = passesFilters(chapter, m.files.filter((f) => f.type === type), filters, "type");
      if (forType && forType.length > 0) typeFacet[type] = (typeFacet[type] || 0) + 1;
    }
    // Chapter facet: chapters matching every other facet, count = matching files.
    const forChapter = passesFilters(chapter, m.files, filters, "chapter");
    if (forChapter && forChapter.length > 0) {
      chapterFacet[chapter.id] = forChapter.length;
      chapterOptions.push({
        id: chapter.id,
        label: chapter.name,
        cls: chapter.cls,
        subjectName: chapter.subjectName,
        count: forChapter.length,
      });
    }
  }
  // Keep the selected chapter chip visible even if the other filters exclude it.
  if (filters.chapter && !chapterOptions.some((o) => o.id === filters.chapter)) {
    const selected = index.chapters.find((c) => c.id === filters.chapter);
    if (selected) {
      chapterOptions.unshift({ id: selected.id, label: selected.name, cls: selected.cls, subjectName: selected.subjectName, count: 0 });
    }
  }

  return {
    terms,
    total: matched.length,
    results: matched.map(({ chapter, files, rank }) => ({ chapter, files, rank })),
    facets: { class: classFacet, subject: subjectFacet, fileType: typeFacet, chapter: chapterFacet },
    chapterOptions,
  };
}
