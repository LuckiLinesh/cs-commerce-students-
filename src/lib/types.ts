export type Role = "student";
export type ClassLevel = "11" | "12";
export interface User { id: string; name: string; email: string; role: Role; }
export interface Profile { classLevel: ClassLevel | ""; session: string; subjects: string[]; goal: string; subjectsByClass?: Partial<Record<ClassLevel, string[]>>; compact?: boolean; }
/** A subject library as it exists in the notes manifest, in the order the site lists it. */
export interface SubjectDef {
  slug: string; name: string; classes: ClassLevel[];
}
export interface Bookmark { id: string; title: string; href: string; kind: string; createdAt: string; }
export interface Note { id: string; title: string; body: string; createdAt: string; }
export interface PlanItem { id: string; title: string; date: string; kind: "study" | "revision" | "test"; }
export interface AppNotification { id: string; title: string; body: string; createdAt: string; }
export const SESSIONS = ["2026-27", "2025-26", "2024-25"];
