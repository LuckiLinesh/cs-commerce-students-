import type { SubjectDef, ClassLevel } from "./types";
// Configurable subject catalogue. Chapters are intentionally EMPTY in v1 — content is added later via Admin / DB.
export const SUBJECTS: SubjectDef[] = [
  { slug:"accountancy", name:"Accountancy", category:"academic", classes:["11","12"], blurb:"Theory, formats and numerical practice — structure ready for class-specific chapters.", accent:"from-cyan-400 to-sky-600" },
  { slug:"business-studies", name:"Business Studies", category:"academic", classes:["11","12"], blurb:"Class-specific chapters with case-study learning built into the chapter template.", accent:"from-sky-400 to-blue-700" },
  { slug:"economics", name:"Economics", category:"academic", classes:["11","12"], blurb:"Statistics, micro and macro foundations, kept in separate class sections.", accent:"from-teal-300 to-cyan-600", sections:{ "11":["Statistics for Economics","Introductory Microeconomics"], "12":["Introductory Macroeconomics","Indian Economic Development"] } },
  { slug:"english-core", name:"English Core", category:"language", classes:["11","12"], blurb:"Core English textbooks and chapters, organised by class.", accent:"from-indigo-400 to-sky-600" },
  { slug:"english-elective", name:"English Elective", category:"language", classes:["11","12"], blurb:"Elective English kept distinct from English Core.", accent:"from-violet-400 to-indigo-600" },
  { slug:"mathematics", name:"Mathematics", category:"academic", classes:["11","12"], blurb:"Formulas, worked practice and interactive tools ready in the chapter architecture.", accent:"from-blue-400 to-indigo-700" },
  { slug:"applied-mathematics", name:"Applied Mathematics", category:"academic", classes:["11","12"], blurb:"A separate subject from Mathematics, with its own chapters and practice slots.", accent:"from-cyan-500 to-teal-600" },
  { slug:"informatics-practices", name:"Informatics Practices", category:"academic", classes:["11","12"], blurb:"Kept separate from Information Technology (802).", accent:"from-emerald-400 to-cyan-600" },
  { slug:"information-technology", name:"Information Technology", code:"802", category:"skill", classes:["11","12"], blurb:"Skill subject (802) with practical-oriented chapter structure.", accent:"from-sky-500 to-cyan-400" },
  { slug:"entrepreneurship", name:"Entrepreneurship", category:"academic", classes:["11","12"], blurb:"A standalone academic subject structure.", accent:"from-amber-300 to-orange-500" },
  { slug:"marketing", name:"Marketing", code:"812", category:"skill", classes:["11","12"], blurb:"Skill subject (812) with its own chapter and activity slots.", accent:"from-fuchsia-400 to-sky-600" },
  // Configurable additions — schools opt in during onboarding / admin.
  { slug:"legal-studies", name:"Legal Studies", category:"academic", optional:true, classes:["11","12"], blurb:"Configurable subject — enable per class and session in Admin.", accent:"from-slate-400 to-blue-600" },
  { slug:"computer-science", name:"Computer Science", category:"academic", optional:true, classes:["11","12"], blurb:"Configurable subject — kept distinct from Informatics Practices and IT.", accent:"from-cyan-400 to-indigo-600" },
  { slug:"physical-education", name:"Physical Education", category:"academic", optional:true, classes:["11","12"], blurb:"Configurable subject — enable per class and session in Admin.", accent:"from-lime-400 to-emerald-600" },
  { slug:"psychology", name:"Psychology", category:"academic", optional:true, classes:["11","12"], blurb:"Configurable subject — enable per class and session in Admin.", accent:"from-pink-400 to-violet-600" },
  { slug:"artificial-intelligence", name:"Artificial Intelligence", category:"skill", optional:true, classes:["11","12"], blurb:"Configurable skill subject slot for future content.", accent:"from-violet-500 to-cyan-500" },
  { slug:"data-science", name:"Data Science", category:"skill", optional:true, classes:["11","12"], blurb:"Configurable skill subject slot for future content.", accent:"from-blue-500 to-teal-500" },
];
export const subjectBySlug = (slug: string) => SUBJECTS.find(s => s.slug === slug);
export const subjectsForClass = (c: ClassLevel) => SUBJECTS.filter(s => s.classes.includes(c));
export const categoryLabel = (c: SubjectDef["category"]) => c === "skill" ? "Skill subject" : c === "language" ? "Language" : "Academic elective";
