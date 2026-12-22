import { describe, it, expect } from "vitest";
import {
  CLASS_LEVELS,
  chapterDescription,
  getChapter,
  getClass,
  getFileById,
  getPaperSubject,
  getPapers,
  getSubject,
  manifest,
  subjectSections,
} from "@/lib/notes";
import { notesObjectUrl } from "@/lib/notes-config";
import { downloadHref, downloadLabel, formatBytes, previewHref, visibleTypeLabel } from "@/lib/notes-format";

describe("notes manifest access", () => {
  it("matches the generated manifest totals", () => {
    expect(manifest.totals).toEqual({ files: 1289, bytes: 1115037940, chapters: 180, subjects: 15 });
    expect(manifest.failures).toHaveLength(0);
    expect(manifest.pending).toHaveLength(0);
    expect(manifest.unplacedChapters).toHaveLength(0);
    expect(manifest.emptySubjects).toHaveLength(0);
  });

  it("lists both classes with manifest-derived counts", () => {
    const c11 = getClass("11")!;
    const c12 = getClass("12")!;
    expect(c11.subjects.map((s) => s.slug)).toEqual([
      "accountancy",
      "business-studies",
      "economics",
      "english-core",
      "entrepreneurship",
      "informatics-practices",
      "information-technology",
    ]);
    expect(c11.chapterCount).toBe(89);
    expect(c11.fileCount).toBe(615);

    expect(c12.subjects.map((s) => s.slug)).toEqual([
      "accountancy",
      "business-studies",
      "introductory-macroeconomics",
      "indian-economic-development",
      "english-core",
      "entrepreneurship",
      "informatics-practices",
      "information-technology",
    ]);
    expect(c12.chapterCount).toBe(91);
    expect(c12.fileCount).toBe(629);
    expect(c11.chapterCount + c12.chapterCount).toBe(manifest.totals.chapters);
    expect(c11.fileCount + c12.fileCount + getPapers().subjects.reduce((n, s) => n + s.years.reduce((m, y) => m + y.files.length, 0), 0)).toBe(manifest.totals.files);
    expect(getClass("13")).toBeNull();
  });

  it("publishes Entrepreneurship and Informatics Practices with the chapters found in the source", () => {
    const e11 = getSubject("11", "entrepreneurship")!.subject;
    const e12 = getSubject("12", "entrepreneurship")!.subject;
    expect(e11.chapterCount).toBe(7);
    expect(e11.fileCount).toBe(49);
    expect(e12.chapterCount).toBe(6);
    expect(e12.fileCount).toBe(42);

    const ip11 = getSubject("11", "informatics-practices")!.subject;
    const ip12 = getSubject("12", "informatics-practices")!.subject;
    expect(ip11.chapterCount).toBe(15);
    expect(ip11.fileCount).toBe(105);
    expect(ip12.chapterCount).toBe(14);
    expect(ip12.fileCount).toBe(98);
    expect(ip12.expectedChapterCount).toBe(15);

    // The one empty folder in the source: recorded, never shown as a chapter.
    expect(manifest.emptyChapters.map((c) => `${c.cls}/${c.subject}/${c.chapter}`)).toEqual([
      "12/informatics-practices/E-Waste and Health Concerns",
    ]);
    expect(ip12.chapters.every((c) => c.files.length > 0)).toBe(true);
    expect(getChapter("12", "informatics-practices", "e-waste-and-health-concerns")).toBeNull();
  });

  it("groups Class 11 Economics into its two books and splits Class 12 Economics into two libraries", () => {
    const eco11 = getSubject("11", "economics")!.subject;
    const sections = subjectSections(eco11);
    expect(sections.map((s) => s.name)).toEqual(["Statistics for Economics", "Introductory Microeconomics"]);
    expect(sections[0].chapters.length).toBe(8);
    expect(sections[1].chapters.length).toBe(5);
    expect(getChapter("11", "economics", "statistics-for-economics-introduction")!.book).toBe("Statistics for Economics");
    expect(getChapter("11", "economics", "market-equilibrium")!.book).toBe("Introductory Microeconomics");

    // Class 12 Economics no longer exists as a single library.
    expect(getSubject("12", "economics")).toBeNull();

    const macro = getSubject("12", "introductory-macroeconomics")!.subject;
    expect(macro.sections).toBeNull();
    expect(macro.chapters.map((c) => c.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(macro.chapters.map((c) => c.name)).toEqual([
      "Introduction to Macroeconomics",
      "National Income Accounting",
      "Money and Banking",
      "Determination of Income and Employment",
      "Government Budget and the Economy",
      "Open Economy Macroeconomics",
    ]);

    const ied = getSubject("12", "indian-economic-development")!.subject;
    expect(ied.sections).toBeNull();
    expect(ied.chapters.map((c) => c.order)).toEqual([7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(ied.chapters[0].name).toBe("Indian Economy on the Eve of Independence");
    expect(ied.chapters.at(-1)!.name).toBe("Comparative Development Experiences of India and its Neighbours");
    expect(macro.chapterCount + ied.chapterCount).toBe(15);
    expect(subjectSections(ied)[0].name).toBe("");
  });

  it("keeps chapters in index order and only exposes real chapters", () => {
    const acc = getSubject("11", "accountancy")!.subject;
    expect(acc.chapters.map((c) => c.order)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(acc.chapters[0].name).toBe("Introduction to Accounting");
    expect(acc.chapters[0].files[0].type).toBe("Notes");
    expect(acc.chapters[0].files[0].filename).toBe("Introduction to Accounting - Notes.pdf");
    expect(getChapter("11", "accountancy", "not-a-chapter")).toBeNull();
    expect(getChapter("12", "entrepreneurship", "entrepreneurial-opportunities")).not.toBeNull();
    expect(getChapter("12", "entrepreneurship", "anything-else")).toBeNull();
  });

  it("never lists an index or a start-here file and reports no missing file types", () => {
    for (const cls of CLASS_LEVELS) {
      for (const subject of manifest.classes[cls].subjects) {
        expect(subject).not.toHaveProperty("index");
        for (const chapter of subject.chapters) {
          expect(chapter.files.length).toBeGreaterThan(0);
          expect(chapter.missing).toEqual([]);
          for (const file of chapter.files) {
            expect(file.filename.toLowerCase()).not.toMatch(/^(00\s*-?\s*index|index\.pdf)/);
            expect(file.filename.toLowerCase()).not.toContain("start here");
          }
        }
      }
    }
    const english = getSubject("11", "english-core")!.subject.chapters[0];
    expect(english.files.map((f) => f.type)).not.toContain("Formula Sheet");
    expect(manifest.rootFiles.map((f) => f.filename)).not.toContain("Start here.pdf");
  });

  it("finds every served file for the download route and keeps papers Class 12 only", () => {
    const notes = getFileById("c11-accountancy-introduction-to-accounting-notes")!;
    expect(notes.group).toBe("library");
    expect(notes.file.filename).toBe("Introduction to Accounting - Notes.pdf");
    expect(notes.chapterName).toBe("Introduction to Accounting");
    expect(notes.file.bytes).toBe(8161277);
    expect(getFileById("c11-accountancy-index")).toBeNull();

    const paper = getFileById("c12-papers-accountancy-2026-question-paper")!;
    expect(paper.group).toBe("paper");
    expect(paper.file.filename).toBe("Accountancy 2026 - Question Paper.pdf");
    expect(getFileById("does-not-exist")).toBeNull();

    const papers = getPapers();
    expect(papers.subjects).toHaveLength(5);
    expect(papers.subjects.map((s) => s.name)).toEqual([
      "Accountancy",
      "Business Studies",
      "Economics",
      "English Core",
      "Information Technology",
    ]);
    expect(getPaperSubject("12", "accountancy")!.years.map((y) => y.year)).toEqual(["2026", "2025", "2024", "2023"]);
    expect(getPaperSubject("11", "accountancy")).toBeNull();
    expect(getPaperSubject("12", "entrepreneurship")).toBeNull();
    for (const s of papers.subjects) {
      for (const y of s.years) {
        const types = y.files.map((f) => f.type);
        expect(types).toContain("Question Paper");
        expect(types).toContain("Worked Answers");
        expect(types.slice(0, 2)).toEqual(["Question Paper", "Worked Answers"]);
        expect(y.files.every((f) => /\.pdf$/i.test(f.filename))).toBe(true);
      }
    }
  });

  it("has a one-sentence description for every published chapter", () => {
    for (const cls of CLASS_LEVELS) {
      for (const subject of manifest.classes[cls].subjects) {
        for (const chapter of subject.chapters) {
          const text = chapterDescription(cls, subject.slug, chapter.slug);
          expect(text.length, `${cls}/${subject.slug}/${chapter.slug}`).toBeGreaterThan(15);
          expect(text.split(/\s+/).length, `${cls}/${subject.slug}/${chapter.slug}`).toBeGreaterThanOrEqual(5);
        }
      }
    }
  });
});

describe("notes config and formatting", () => {
  it("builds object URLs from one configurable base", () => {
    expect(notesObjectUrl("notes/11/accountancy/00 index.pdf")).toMatch(
      /\/storage\/v1\/object\/public\/notes\/notes\/11\/accountancy\/00%20index\.pdf$/,
    );
    expect(Object.keys(manifest.classes["11"].subjects[0].chapters[0].files[0])).toContain("storagePath");
  });

  it("formats bytes and builds plain links and accessible names", () => {
    expect(formatBytes(1_100_000)).toBe("1.1 MB");
    expect(formatBytes(956_000)).toBe("956 KB");
    expect(downloadLabel("Introduction to Accounting - Notes.pdf")).toBe("Download Introduction to Accounting - Notes.pdf");
    expect(previewHref("abc")).toBe("/api/notes/abc?inline=1");
    expect(downloadHref("abc")).toBe("/api/notes/abc");
    expect(visibleTypeLabel("Introduction to Accounting - Notes.pdf", "Notes")).toBeNull();
    expect(visibleTypeLabel("Some file.pdf", "Notes")).toBe("Notes");
  });
});
