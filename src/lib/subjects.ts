import type { SubjectDef, ClassLevel } from "./types";
// The CS catalogue: exactly nine subjects, in official order.
// Chapters are intentionally EMPTY - content is added later via Admin / DB.
export const SUBJECTS: SubjectDef[] = [
  { slug:"english-core", name:"English Core", category:"language", classes:["11","12"], blurb:"Textbooks and chapters, organised by class." },
  { slug:"accountancy", name:"Accountancy", category:"academic", classes:["11","12"], blurb:"Theory, formats and numerical practice." },
  { slug:"business-studies", name:"Business Studies", category:"academic", classes:["11","12"], blurb:"Chapters with real business case studies." },
  { slug:"economics", name:"Economics", category:"academic", classes:["11","12"], blurb:"Statistics, micro and macro foundations.", sections:{ "11":["Statistics for Economics","Introductory Microeconomics"], "12":["Introductory Macroeconomics","Indian Economic Development"] } },
  { slug:"information-technology", name:"Information Technology", code:"802", category:"skill", classes:["11","12"], blurb:"Skill subject 802, practical and hands-on." },
  { slug:"informatics-practices", name:"Informatics Practices", category:"academic", classes:["11","12"], blurb:"Programming and data skills." },
  { slug:"entrepreneurship", name:"Entrepreneurship", category:"academic", classes:["11","12"], blurb:"From first idea to a business plan." },
  { slug:"mathematics", name:"Mathematics", category:"academic", classes:["11","12"], blurb:"Formulas, practice and problem solving." },
  { slug:"applied-mathematics", name:"Applied Mathematics", category:"academic", classes:["11","12"], blurb:"Real-world applications, separate from Maths." },
];
export const subjectBySlug = (slug: string) => SUBJECTS.find(s => s.slug === slug);
export const subjectsForClass = (c: ClassLevel) => SUBJECTS.filter(s => s.classes.includes(c));
export const categoryLabel = (c: SubjectDef["category"]) => c === "skill" ? "Skill subject" : c === "language" ? "Language" : "Academic elective";
export const SUBJECT_GROUPS: { key: SubjectDef["category"]; label: string }[] = [
  { key: "language", label: "Language" },
  { key: "academic", label: "Academic electives" },
  { key: "skill", label: "Skill subject" },
];
/** Groups subjects by category, keeping the order in which each category first appears. */
export const groupSubjectsByCategory = (subs: SubjectDef[]) =>
  SUBJECT_GROUPS
    .map(g => ({ ...g, subjects: subs.filter(s => s.category === g.key) }))
    .filter(g => g.subjects.length > 0);
