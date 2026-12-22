import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EMPTY_FILTERS, searchNotes, type NotesSearchIndex } from "@/lib/search";

const index = JSON.parse(
  readFileSync(path.resolve(process.cwd(), "public/notes-search-index.json"), "utf8"),
) as NotesSearchIndex;

describe("static notes search index", () => {
  it("covers every published chapter and subject library", () => {
    expect(index.chapters).toHaveLength(180);
    expect(index.subjects).toHaveLength(15);
    expect(index.fileTypes).toContain("Formula Sheet");
    expect(index.fileTypes).toContain("Practice Test");
  });

  it("never expands abbreviations: 'brs' finds nothing", () => {
    const out = searchNotes(index, "brs");
    expect(out.results).toEqual([]);
    expect(out.total).toBe(0);
  });

  it("finds a chapter by its real words, chapter first, with its real files", () => {
    const out = searchNotes(index, "Bank Reconciliation");
    expect(out.results.length).toBeGreaterThan(0);
    const first = out.results[0];
    expect(first.chapter.name).toBe("Bank Reconciliation Statement");
    expect(first.chapter.cls).toBe("11");
    expect(first.chapter.subjectName).toBe("Accountancy");
    expect(first.files.length).toBe(first.chapter.files.length);
    expect(first.files.some((f) => f.type === "Notes" && f.filename.endsWith(".pdf"))).toBe(true);
  });

  it("matches file names and types when the chapter name does not match", () => {
    const out = searchNotes(index, "formula");
    expect(out.results.length).toBeGreaterThan(0);
    for (const r of out.results) {
      expect(r.chapter.name.toLowerCase()).not.toContain("formula");
      expect(r.files.length).toBeGreaterThan(0);
      for (const f of r.files) expect(f.type).toBe("Formula Sheet");
    }
  });

  it("matches subject names across both classes and returns chapters of that subject", () => {
    const out = searchNotes(index, "Entrepreneurship");
    const names = out.results.map((r) => r.chapter.name);
    expect(names).toContain("Entrepreneurship: Concept and Functions");
    expect(names).toContain("Entrepreneurial Opportunities");
    expect(names).toContain("Resource Mobilization");
    const own = out.results.filter((r) => r.chapter.subject === "entrepreneurship");
    expect(own.length).toBeGreaterThanOrEqual(13);
    expect(own.map((r) => r.chapter.name)).toContain("Entrepreneurship: Concept and Functions");
    expect(own.map((r) => r.chapter.name)).toContain("Entrepreneurial Opportunities");
    expect(own.map((r) => r.chapter.name)).toContain("Resource Mobilization");
    expect(new Set(own.map((r) => r.chapter.cls))).toEqual(new Set(["11", "12"]));
  });

  it("finds both books of the split Class 12 Economics without an economics library in Class 12", () => {
    const macro = searchNotes(index, "National Income Accounting");
    expect(macro.results[0].chapter.cls).toBe("12");
    expect(macro.results[0].chapter.subject).toBe("introductory-macroeconomics");
    const ied = searchNotes(index, "Indian Economy on the Eve of Independence");
    expect(ied.results[0].chapter.cls).toBe("12");
    expect(ied.results[0].chapter.subject).toBe("indian-economic-development");
    expect(index.subjects.some((s) => s.slug === "economics" && s.cls === "12")).toBe(false);
  });

  it("combines class, subject, file type and chapter filters with real counts", () => {
    const accountancy11 = searchNotes(index, "", { ...EMPTY_FILTERS, cls: "11", subject: "accountancy" });
    expect(accountancy11.results).toHaveLength(15);
    // Class chips ignore the class filter (so you can switch or combine) but respect the subject filter.
    expect(accountancy11.facets.class).toEqual({ "11": 15, "12": 14 });

    const withNotes = searchNotes(index, "", { ...EMPTY_FILTERS, cls: "11", subject: "accountancy", type: "Notes" });
    expect(withNotes.results).toHaveLength(15);
    for (const r of withNotes.results) {
      expect(r.files.every((f) => f.type === "Notes")).toBe(true);
    }
    // File-type facet counts are the number of matching chapters that contain the type.
    expect(withNotes.facets.fileType.Notes).toBe(15);
    expect(withNotes.facets.fileType["Formula Sheet"]).toBeUndefined();

    const oneChapter = searchNotes(index, "bank reconciliation", { ...EMPTY_FILTERS, cls: "11", subject: "accountancy", type: "Notes" });
    expect(oneChapter.results).toHaveLength(1);
    const chapterId = oneChapter.results[0].chapter.id;
    expect(oneChapter.results[0].files).toHaveLength(1);
    expect(oneChapter.results[0].files[0].type).toBe("Notes");
    expect(oneChapter.facets.chapter[chapterId]).toBe(1);
    const chapterOption = oneChapter.chapterOptions.find((o) => o.id === chapterId)!;
    expect(chapterOption.label).toBe("Bank Reconciliation Statement");
    expect(chapterOption.count).toBe(1);

    const onlyChapter = searchNotes(index, "", { ...EMPTY_FILTERS, chapter: chapterId, type: "MCQs" });
    expect(onlyChapter.results).toHaveLength(1);
    expect(onlyChapter.results[0].files.map((f) => f.type)).toEqual(["MCQs"]);
  });

  it("returns no results for text that matches nothing, with facets at zero", () => {
    const out = searchNotes(index, "zzzz not a chapter");
    expect(out.results).toEqual([]);
    expect(out.facets.class).toEqual({});
    expect(out.facets.fileType).toEqual({});
    expect(out.chapterOptions).toEqual([]);
  });

  it("ranks chapter-name matches before file-only matches", () => {
    const out = searchNotes(index, "accountancy");
    expect(out.total).toBeGreaterThan(0);
    const firstFileOnly = out.results.findIndex((r) => r.rank === 1);
    const lastChapter = out.results.map((r) => r.rank).lastIndexOf(0);
    if (firstFileOnly >= 0) expect(firstFileOnly).toBeGreaterThan(lastChapter);
  });
});
