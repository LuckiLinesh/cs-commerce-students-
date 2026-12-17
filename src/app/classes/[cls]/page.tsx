import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, GraduationCap } from "lucide-react";
import { subjectsForClass, categoryLabel } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
export async function generateStaticParams() { return [{ cls: "11" }, { cls: "12" }]; }
export default async function ClassPage({ params }: { params: Promise<{ cls: string }> }) {
  const { cls } = await params;
  if (cls !== "11" && cls !== "12") notFound();
  const subs = subjectsForClass(cls as ClassLevel);
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 pt-36 sm:px-6">
      <p className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-hover)]"><GraduationCap size={14} /> CBSE · Session {SESSIONS[0]} · configurable per school</p>
      <h1 className="mt-5 font-display text-5xl font-extrabold text-white">Class {cls}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-300">Your {cls === "11" ? "foundation year" : "board year"} library. Pick a subject to see its chapter structure — chapters fill in as CS publishes content, subject by subject. Not every school offers every subject; enable yours in onboarding.</p>
      <h2 className="mt-10 font-display text-xl font-bold text-white">Subjects</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subs.map(s => (
          <Link key={s.slug} href={`/classes/${cls}/subjects/${s.slug}`} className="glass group relative overflow-hidden rounded-3xl p-5">
            <div className={`absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${s.accent} opacity-25 blur-2xl transition group-hover:opacity-45`} />
            <span className="relative rounded-full border border-cyan-200/20 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-cyan-100">{categoryLabel(s.category)}{s.code ? ` · ${s.code}` : ""}</span>
            <h3 className="relative mt-4 font-display text-xl font-bold text-white">{s.name}</h3>
            <p className="relative mt-2 line-clamp-2 text-sm text-slate-300">{s.blurb}</p>
            <span className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300">Open subject <ArrowRight size={15} /></span>
          </Link>
        ))}
      </div>
      <div className="glass mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <p className="font-semibold text-white">Switch class</p>
        <nav className="segmented" aria-label="Class">
          <Link href="/classes/11" aria-current={cls === "11" ? "page" : undefined}>Class 11</Link>
          <Link href="/classes/12" aria-current={cls === "12" ? "page" : undefined}>Class 12</Link>
        </nav>
      </div>
    </section>
  );
}
