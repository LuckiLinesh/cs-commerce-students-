import { describe, it, expect } from "vitest";
import {
  CLASS_LEVELS,
  chapterDescription,
  chapterTypes,
  getChapter,
  getClass,
  getFileById,
  getPaperSubject,
  getPapers,
  getSubject,
  manifest,
  missingTypes,
  subjectSections,
} from "@/lib/notes";
import { notesObjectUrl, notesThumbnailUrl } from "@/lib/notes-config";
import { chapterFilesLabel, downloadLabel, formatBytes, subjectChapterLabel } from "@/lib/notes-format";

describe("notes manifest access", () => {
  it("matches the generated manifest totals", () => {
    expect(manifest.totals).toMatchObject({ files: 980, chapters: 140, subjects: 12 });
    expect(manifest.pending).toHaveLength(20);
    expect(manifest.papers.index?.filename).toBe("00 - Index.pdf");
  });

  it("lists both classes with honest, manifest-derived counts", () => {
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
    expect(c11.chapterCount).toBe(69);
    expect(c11.fileCount).toBe(475);
    expect(c11.subjects.reduce((n, s) => n + s.chapters.length, 0)).toBe(69);
    expect(c11.catalogueOnly).toEqual([]);

    expect(c12.subjects.map((s) => s.slug)).toEqual([
      "accountancy",
      "business-studies",
      "economics",
      "english-core",
      "information-technology",
    ]);
    expect(c12.chapterCount).toBe(71);
    expect(c12.fileCount).toBe(489);
    expect(c12.catalogueOnly.map((e) => e.name)).toEqual(["Entrepreneurship", "Informatics Practices"]);
    expect(getClass("13")).toBeNull();
  });

  it("marks the two Class 11 partial subjects honestly and never exposes empty subjects as pages", () => {
    const entre = getSubject("11", "entrepreneurship")!.subject;
    const ip = getSubject("11", "informatics-practices")!.subject;
    expect(entre.chapterCount).toBe(1);
    expect(entre.expectedChapterCount).toBe(7);
    expect(ip.chapterCount).toBe(1);
    expect(ip.expectedChapterCount).toBe(15);
    expect(getSubject("12", "entrepreneurship")).toBeNull();
    expect(getSubject("12", "informatics-practices")).toBeNull();
    expect(getSubject("11", "mathematics")).toBeNull();
  });

  it("groups Class 11 Economics into its two books and keeps Class 12 Economics flat", () => {
    const eco11 = getSubject("11", "economics")!.subject;
    const sections = subjectSections(eco11);
    expect(sections.map((s) => s.name)).toEqual(["Statistics for Economics", "Introductory Microeconomics"]);
    expect(sections[0].chapters.length).toBe(8);
    expect(sections[1].chapters.length).toBe(5);
    const first = getChapter("11", "economics", "statistics-for-economics-introduction")!;
    expect(first.book).toBe("Statistics for Economics");
    const last = getChapter("11", "economics", "market-equilibrium")!;
    expect(last.book).toBe("Introductory Microeconomics");

    const eco12 = getSubject("12", "economics")!.subject;
    expect(eco12.sections).toBeNull();
    expect(subjectSections(eco12)[0].name).toBe("");
    expect(eco12.chapters).toHaveLength(15);
    for (const chapter of eco12.chapters) {
      expect(getChapter("12", "economics", chapter.slug)!.book).toBeNull();
    }
  });

  it("keeps chapters in index order and only exposes real chapters", () => {
    const acc = getSubject("11", "accountancy")!.subject;
    expect(acc.chapters.map((c) => c.order)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(acc.chapters[0].name).toBe("Introduction to Accounting");
    expect(acc.index?.filename).toBe("00 Index.pdf");
    expect(acc.chapters[0].files[0].type).toBe("Notes");
    expect(getChapter("11", "accountancy", "not-a-chapter")).toBeNull();
    expect(getChapter("12", "entrepreneurship", "anything")).toBeNull();
  });

  it("builds tabs only from types that exist and reports missing types from the manifest", () => {
    const complete = getChapter("11", "accountancy", "introduction-to-accounting")!;
    expect(chapterTypes(complete.chapter)).toEqual([
      "Notes",
      "Quick Revision",
      "Definitions",
      "MCQs",
      "Short Answers",
      "Long Answers",
      "Practice Test",
    ]);
    expect(missingTypes(complete.chapter)).toEqual([]);
    const english = getSubject("11", "english-core")!.subject.chapters[0];
    expect(chapterTypes(english)).not.toContain("Formula Sheet");
  });

  it("finds every file for the download route and keeps papers Class 12 only", () => {
    const index = getFileById("c11-accountancy-index")!;
    expect(index.file.filename).toBe("00 Index.pdf");
    expect(index.group).toBe("index");
    const notes = getFileById("c11-accountancy-introduction-to-accounting-notes")!;
    expect(notes.group).toBe("library");
    expect(notes.chapterName).toBe("Introduction to Accounting");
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
    expect(getPaperSubject("12", "accountancy")!.years.map((y) => y.year)).toEqual(["2026", "2024"]);
    expect(getPaperSubject("11", "accountancy")).toBeNull();
    expect(getPaperSubject("12", "entrepreneurship")).toBeNull();
    for (const s of papers.subjects) {
      for (const y of s.years) {
        expect(y.files.map((f) => f.type)).toEqual(["Question Paper", "Worked Answers"]);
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
    expect(notesThumbnailUrl("c11-accountancy-index")).toMatch(/\/notes\/notes\/thumbs\/c11-accountancy-index\.jpg$/);
  });

  it("formats honest counts and accessible download names", () => {
    expect(formatBytes(1_100_000)).toBe("1.1 MB");
    expect(formatBytes(956_000)).toBe("956 KB");
    expect(downloadLabel("Notes", "Bank Reconciliation Statement", 1_100_000)).toBe(
      "Download 1.1 MB — Notes for Bank Reconciliation Statement, PDF",
    );
    expect(chapterFilesLabel(7, 7)).toBe("7 files");
    expect(chapterFilesLabel(5, 7)).toBe("5 of 7 files");
    expect(subjectChapterLabel(1, 7)).toBe("1 chapter so far");
    expect(subjectChapterLabel(15, 15)).toBe("15 chapters");
  });
});
