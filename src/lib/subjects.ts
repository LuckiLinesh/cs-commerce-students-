import type { SubjectDef, ClassLevel } from "./types";

// The subject libraries, in the same order as data/notes-manifest.json.
// Class 12 Economics is split into its two NCERT books. Keep in step with the
// manifest; tests/unit/subjects.test.ts checks the two lists match.
export const SUBJECTS: SubjectDef[] = [
  { slug: "accountancy", name: "Accountancy", classes: ["11", "12"] },
  { slug: "business-studies", name: "Business Studies", classes: ["11", "12"] },
  { slug: "economics", name: "Economics", classes: ["11"] },
  { slug: "introductory-macroeconomics", name: "Introductory Macroeconomics", classes: ["12"] },
  { slug: "indian-economic-development", name: "Indian Economic Development", classes: ["12"] },
  { slug: "english-core", name: "English Core", classes: ["11", "12"] },
  { slug: "entrepreneurship", name: "Entrepreneurship", classes: ["11", "12"] },
  { slug: "informatics-practices", name: "Informatics Practices", classes: ["11", "12"] },
  { slug: "information-technology", name: "Information Technology", classes: ["11", "12"] },
];

export const subjectBySlug = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
export const subjectsForClass = (c: ClassLevel) => SUBJECTS.filter((s) => s.classes.includes(c));
