import { describe, it, expect } from "vitest";
import { SUBJECTS, subjectBySlug, subjectsForClass } from "@/lib/subjects";
import { manifest } from "@/lib/notes";

describe("CS subject list for accounts", () => {
  it("contains exactly the nine account subjects in the approved order", () => {
    expect(SUBJECTS.map((s) => s.name)).toEqual([
      "Accountancy",
      "Business Studies",
      "Economics",
      "Introductory Macroeconomics",
      "Indian Economic Development",
      "English Core",
      "Entrepreneurship",
      "Informatics Practices",
      "Information Technology",
    ]);
  });

  it("has unique slugs and serves seven subjects to Class 11 and eight to Class 12", () => {
    expect(new Set(SUBJECTS.map((s) => s.slug)).size).toBe(9);
    expect(subjectsForClass("11").map((s) => s.slug)).toEqual([
      "accountancy",
      "business-studies",
      "economics",
      "english-core",
      "entrepreneurship",
      "informatics-practices",
      "information-technology",
    ]);
    expect(subjectsForClass("12").map((s) => s.slug)).toEqual([
      "accountancy",
      "business-studies",
      "introductory-macroeconomics",
      "indian-economic-development",
      "english-core",
      "entrepreneurship",
      "informatics-practices",
      "information-technology",
    ]);
  });

  it("matches the notes manifest libraries for each class", () => {
    for (const cls of ["11", "12"] as const) {
      const fromManifest = manifest.classes[cls].subjects.map((s) => s.slug).sort();
      expect(subjectsForClass(cls).map((s) => s.slug).sort()).toEqual(fromManifest);
    }
  });

  it("never exposes removed subjects and keeps the official names", () => {
    for (const gone of ["mathematics", "applied-mathematics", "marketing", "legal-studies", "computer-science", "psychology", "physical-education"]) {
      expect(subjectBySlug(gone)).toBeUndefined();
    }
    expect(subjectBySlug("english-core")?.name).toBe("English Core");
    expect(subjectBySlug("informatics-practices")?.name).toBe("Informatics Practices");
    expect(subjectBySlug("information-technology")?.name).toBe("Information Technology");
  });

  it("keeps Class 12 Economics split into its two books", () => {
    expect(subjectBySlug("economics")?.classes).toEqual(["11"]);
    expect(subjectBySlug("introductory-macroeconomics")?.classes).toEqual(["12"]);
    expect(subjectBySlug("indian-economic-development")?.classes).toEqual(["12"]);
    expect(subjectsForClass("12").some((s) => s.slug === "economics")).toBe(false);
  });
});
