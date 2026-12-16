"use client";
import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, Lock } from "lucide-react";
import { subjectBySlug } from "@/lib/subjects";
import { CHAPTER_TABS, SESSIONS } from "@/lib/types";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
const TAB_BODY: Record<string, string> = {
  "Overview": "A chapter overview — key ideas, weightage and how to study this chapter — will appear here once the chapter is published.",
  "Notes": "Full chapter notes will appear here. Nothing is pre-written: content is added by the CS team in Admin, chapter by chapter.",
  "Quick Revision": "A one-page quick revision sheet will appear here once the chapter is published.",
  "Definitions": "Important definitions for this chapter will be listed here once published.",
  "Formula Sheet": "The formula sheet for this chapter will appear here once published.",
  "MCQs": "Multiple-choice questions with answers and explanations will appear here once published.",
  "Short Answers": "Short-answer questions with model answers will appear here once published.",
  "Long Answers": "Long-answer questions with structured model answers will appear here once published.",
  "Case Studies": "Case-study questions and solutions will appear here once published. Business Studies and Economics chapters will use this tab heavily.",
  "Previous-Year Questions": "Previous-year questions, topic-tagged, will appear here once the PYQ bank for this chapter is published.",
  "Solutions": "Step-by-step solutions will appear here once published.",
  "Practice Tests": "Timed practice tests for this chapter will appear here once published.",
};
export default function ChapterPage() {
  const { cls, slug, chapter } = useParams<{ cls: string; slug: string; chapter: string }>();
  const s = subjectBySlug(slug); const [tab, setTab] = useState<string>("Overview");
  const { bookmarks, toggleBookmark } = useStore();
  const href = `/classes/${cls}/subjects/${slug}/chapters/${chapter}`;
  const saved = bookmarks.some(b => b.href === href);
  const isPreview = chapter === "preview";
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-36 sm:px-6">
      <Link href={`/classes/${cls}/subjects/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300"><ArrowLeft size={15} /> {s?.name ?? "Subject"}</Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">Class {cls} · {s?.name ?? slug} · {SESSIONS[0]}</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold text-white">{isPreview ? "Chapter page — template preview" : chapter.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-400"><Lock size={13} /> {isPreview ? "Layout preview only — no content. Real chapters appear here once published." : "Learning material coming soon for this chapter."}</p>
        </div>
        <button onClick={() => toggleBookmark({ title: `${s?.name ?? slug} chapter · Class ${cls}`, href, kind: "Chapter" })} className="btn-ghost text-sm" aria-pressed={saved}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? "Bookmarked" : "Bookmark chapter"}</button>
      </div>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Chapter sections">
        {CHAPTER_TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition ${tab === t ? "bg-cyan-400 font-bold text-navy-950" : "border border-white/12 bg-white/[0.04] text-slate-200 hover:border-cyan-300/50"}`}>{t}</button>)}
      </div>
      <div className="mt-4" role="tabpanel">
        <EmptyState title={`${tab} — coming soon`} body={TAB_BODY[tab]} />
      </div>
      <div className="glass-soft mt-8 grid gap-4 rounded-3xl p-6 text-sm text-slate-300 sm:grid-cols-3">
        <p><span className="font-bold text-white">You’re seeing an empty chapter.</span> CS ships zero invented notes or questions in v1.</p>
        <p><span className="font-bold text-white">Published material:</span> notes, questions and revision resources for this chapter will appear here once they are released.</p>
        <p><span className="font-bold text-white">Progress:</span> chapter completion tracking hooks into these tabs once content exists.</p>
      </div>
    </section>
  );
}
