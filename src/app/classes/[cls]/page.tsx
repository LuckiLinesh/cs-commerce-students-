import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, GraduationCap } from "lucide-react";
import { subjectsForClass, groupSubjectsByCategory } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
export async function generateStaticParams() { return [{ cls: "11" }, { cls: "12" }]; }
export default async function ClassPage({ params }: { params: Promise<{ cls: string }> }) {
  const { cls } = await params;
  if (cls !== "11" && cls !== "12") notFound();
  const groups = groupSubjectsByCategory(subjectsForClass(cls as ClassLevel));
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-36 sm:px-6">
      <p className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-hover)]"><GraduationCap size={14} /> CBSE · Session {SESSIONS[0]}</p>
      <h1 className="mt-5 font-display text-[length:var(--type-display)] text-[var(--fg)]">Class {cls}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-[var(--muted)]">Your {cls === "11" ? "foundation year" : "board year"} library. Pick a subject to see its chapter structure — chapters fill in as CS publishes content, subject by subject. Not every school offers every subject; enable yours in onboarding.</p>
      {groups.map(g => (
        <section key={g.key} className="mt-10" aria-label={g.label}>
          <h2 className="font-display text-[length:var(--type-title)] text-[var(--fg)]">{g.label}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {g.subjects.map(s => (
              <Link key={s.slug} href={`/classes/${cls}/subjects/${s.slug}`} className="glass group flex items-center justify-between gap-4 p-5 transition-colors duration-150 hover:border-[var(--line-strong)]">
                <span className="min-w-0">
                  <h3 className="font-display text-lg font-semibold text-[var(--fg)]">{s.name}</h3>
                  <span className="mt-1 block truncate text-sm text-[var(--muted)]">{s.blurb}</span>
                </span>
                <ChevronRight size={18} strokeWidth={1.8} aria-hidden className="shrink-0 text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <div className="glass mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="font-semibold text-[var(--fg)]">Switch class</p>
        <nav className="segmented" aria-label="Class">
          <Link href="/classes/11" aria-current={cls === "11" ? "page" : undefined}>Class 11</Link>
          <Link href="/classes/12" aria-current={cls === "12" ? "page" : undefined}>Class 12</Link>
        </nav>
      </div>
    </section>
  );
}
