export type Role = "student" | "admin";
export type ClassLevel = "11" | "12";
export type SubjectCategory = "academic" | "skill" | "language";
export interface User { id: string; name: string; email: string; role: Role; }
export interface Profile { classLevel: ClassLevel | ""; session: string; subjects: string[]; goal: string; subjectsByClass?: Partial<Record<ClassLevel, string[]>>; compact?: boolean; theme?: string; }
export interface SubjectDef {
  slug: string; name: string; code?: string; category: SubjectCategory; optional?: boolean;
  classes: ClassLevel[]; blurb: string; accent: string; // tailwind-safe full class strings stored in SUBJECT_ACCENTS
  sections?: Partial<Record<ClassLevel, string[]>>;
}
export interface Bookmark { id: string; title: string; href: string; kind: string; createdAt: string; }
export interface Note { id: string; title: string; body: string; createdAt: string; }
export interface PlanItem { id: string; title: string; date: string; kind: "study" | "revision" | "test"; }
export interface AppNotification { id: string; title: string; body: string; createdAt: string; }
export const SESSIONS = ["2026–27", "2025–26", "2024–25"];
export const CHAPTER_TABS = ["Overview","Notes","Quick Revision","Definitions","Formula Sheet","MCQs","Short Answers","Long Answers","Case Studies","Previous-Year Questions","Solutions","Practice Tests"] as const;
