import { describe, it, expect } from "vitest";
import { SUBJECTS, subjectBySlug, subjectsForClass } from "@/lib/subjects";

describe("CS subject catalogue", () => {
  it("contains exactly nine subjects in the approved order", () => {
    expect(SUBJECTS.map(s => s.name)).toEqual([
      "English Core",
      "Accountancy",
      "Business Studies",
      "Economics",
      "Information Technology",
      "Informatics Practices",
      "Entrepreneurship",
      "Mathematics",
      "Applied Mathematics",
    ]);
  });

  it("has unique slugs and serves all nine subjects to both classes", () => {
    expect(new Set(SUBJECTS.map(s => s.slug)).size).toBe(9);
    expect(subjectsForClass("11")).toHaveLength(9);
    expect(subjectsForClass("12")).toHaveLength(9);
  });

  it("never exposes removed subjects", () => {
    for (const gone of ["marketing", "legal-studies", "computer-science", "psychology", "artificial-intelligence", "english-elective", "home-science", "physical-education"]) {
      expect(subjectBySlug(gone)).toBeUndefined();
    }
  });

  it("keeps English Core and Informatics Practices as their official names", () => {
    expect(subjectBySlug("english-core")?.name).toBe("English Core");
    expect(subjectBySlug("informatics-practices")?.name).toBe("Informatics Practices");
    expect(subjectBySlug("information-technology")?.code).toBe("802");
  });

  it("splits Economics into class-specific sections", () => {
    const eco = subjectBySlug("economics");
    expect(eco?.sections?.["11"]).toEqual(["Statistics for Economics", "Introductory Microeconomics"]);
    expect(eco?.sections?.["12"]).toEqual(["Introductory Macroeconomics", "Indian Economic Development"]);
  });
});
