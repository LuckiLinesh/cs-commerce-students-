import type { SubjectDef, ClassLevel } from "./types";
// The CS catalogue: exactly nine subjects, in official order.
// Chapters are intentionally EMPTY — content is added later via Admin / DB.
export const SUBJECTS: SubjectDef[] = [
  { slug:"english-core", name:"English Core", category:"language", classes:["11","12"], blurb:"Core English textbooks and chapters, organised by class.", accent:"from-indigo-400 to-sky-600" },
  { slug:"accountancy", name:"Accountancy", category:"academic", classes:["11","12"], blurb:"Theory, formats and numerical practice — structure ready for class-specific chapters.", accent:"from-cyan-400 to-sky-600" },
  { slug:"business-studies", name:"Business Studies", category:"academic", classes:["11","12"], blurb:"Class-specific chapters with case-study learning built into the chapter template.", accent:"from-sky-400 to-blue-700" },
  { slug:"economics", name:"Economics", category:"academic", classes:["11","12"], blurb:"Statistics, micro and macro foundations, kept in separate class sections.", accent:"from-teal-300 to-cyan-600", sections:{ "11":["Statistics for Economics","Introductory Microeconomics"], "12":["Introductory Macroeconomics","Indian Economic Development"] } },
  { slug:"information-technology", name:"Information Technology", code:"802", category:"skill", classes:["11","12"], blurb:"Skill subject (802) with practical-oriented chapter structure.", accent:"from-sky-500 to-cyan-400" },
  { slug:"informatics-practices", name:"Informatics Practices", category:"academic", classes:["11","12"], blurb:"Kept separate from Information Technology (802).", accent:"from-emerald-400 to-cyan-600" },
  { slug:"entrepreneurship", name:"Entrepreneurship", category:"academic", classes:["11","12"], blurb:"A standalone academic subject structure.", accent:"from-amber-300 to-orange-500" },
  { slug:"mathematics", name:"Mathematics", category:"academic", classes:["11","12"], blurb:"Formulas, worked practice and interactive tools ready in the chapter architecture.", accent:"from-blue-400 to-blue-700" },
  { slug:"applied-mathematics", name:"Applied Mathematics", category:"academic", classes:["11","12"], blurb:"A separate subject from Mathematics, with its own chapters and practice slots.", accent:"from-cyan-500 to-teal-600" },
];
export const subjectBySlug = (slug: string) => SUBJECTS.find(s => s.slug === slug);
export const subjectsForClass = (c: ClassLevel) => SUBJECTS.filter(s => s.classes.includes(c));
export const categoryLabel = (c: SubjectDef["category"]) => c === "skill" ? "Skill subject" : c === "language" ? "Language" : "Academic elective";
