"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, BookOpen, CalendarDays, Code2 } from "lucide-react";
import { subjectBySlug, categoryLabel } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
export default function SubjectPage() {
  const { cls, slug } = useParams<{ cls: string; slug: string }>();
  const s = subjectBySlug(slug); const { bookmarks, toggleBookmark } = useStore();
  if (!s) return <section className="mx-auto max-w-3xl px-4 pt-40"><EmptyState title="Subject not found" body="This subject isn’t in the CS catalogue yet. It may be enabled later by your school or an admin." cta="Back to subjects" href={`/classes/${cls}`} /></section>;
  const href = `/classes/${cls}/subjects/${slug}`; const saved = bookmarks.some(b => b.href === href);
  const sections = s.sections?.[cls as ClassLevel];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-36 sm:px-6">
      <Link href={`/classes/${cls}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300"><ArrowLeft size={15} /> Class {cls} subjects</Link>
      <div className="glass relative mt-5 overflow-hidden rounded-[28px] p-7 sm:p-9">
        <div className={`absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br ${s.accent} opacity-25 blur-3xl`} />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-cyan-200/25 bg-white/5 px-3 py-1 text-xs font-semibold text-cyan-100">{s.optional ? "Optional · " : ""}{categoryLabel(s.category)}</span>
              {s.code && <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-100"><Code2 size={12} /> Code {s.code}</span>}
              <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-200">Class {cls}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-xs text-slate-200"><CalendarDays size={12} /> {SESSIONS[0]}</span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-extrabold text-white sm:text-5xl">{s.name}</h1>
            <p className="mt-3 leading-relaxed text-slate-300">{s.blurb}</p>
          </div>
          <button onClick={() => toggleBookmark({ title: `${s.name} · Class ${cls}`, href, kind: "Subject" })} className="btn-ghost text-sm" aria-pressed={saved}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? "Bookmarked" : "Bookmark"}</button>
        </div>
        <div className="relative mt-7 grid gap-3 sm:grid-cols-3">
          {[{ k: "Chapters", v: "Coming soon" }, { k: "Your progress", v: "No activity yet" }, { k: "Content status", v: "Structure ready" }].map(x => <div key={x.k} className="rounded-2xl bg-navy-950/50 p-4"><p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">{x.k}</p><p className="mt-1 font-display font-bold text-white">{x.v}</p></div>)}
        </div>
      </div>

      {sections && (
        <div className="mt-8">
          <h2 className="font-display text-2xl font-bold text-white">Sections in Class {cls}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{sections.map(sec => <article key={sec} className="glass-soft rounded-3xl p-6"><BookOpen className="text-cyan-300" /><h3 className="mt-3 font-display text-lg font-bold text-white">{sec}</h3><p className="mt-1 text-sm text-slate-300">Chapters will be listed here once published for session {SESSIONS[0]}.</p></article>)}</div>
        </div>
      )}

      <h2 className="mt-10 font-display text-2xl font-bold text-white">Chapters</h2>
      <div className="mt-4"><EmptyState title="Chapter content coming soon" body="Chapters for this subject will appear here as CS publishes them. The chapter page template — overview, notes, revision, MCQs, PYQs, solutions and tests — is already built and waiting." cta="Preview the chapter page layout" href={`/classes/${cls}/subjects/${slug}/chapters/preview`} /></div>
      <p className="mt-4 text-center text-xs text-slate-400">No chapters are invented or pre-filled. Syllabus order will follow verified CBSE/session structure when content is added in Admin.</p>
    </section>
  );
}
