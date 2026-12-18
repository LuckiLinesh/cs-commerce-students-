"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Bookmark, BookmarkCheck, Lock } from "lucide-react";
import { subjectBySlug } from "@/lib/subjects";
import { CHAPTER_TABS, SESSIONS, type ClassLevel } from "@/lib/types";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
const TAB_BODY: Record<string, string> = {
  "Overview": "A chapter overview — key ideas, weightage and how to study this chapter — will appear here once the chapter is published.",
  "Notes": "Full chapter notes will appear here once the chapter is published.",
  "Quick Revision": "A one-page quick revision sheet will appear here once the chapter is published.",
  "Definitions": "Important definitions for this chapter will be listed here once published.",
  "Formula Sheet": "The formula sheet for this chapter will appear here once published.",
  "MCQs": "Multiple-choice questions with answers and explanations will appear here once published.",
  "Short Answers": "Short-answer questions with model answers will appear here once published.",
  "Long Answers": "Long-answer questions with structured model answers will appear here once published.",
  "Case Studies": "Case-study questions and solutions will appear here once published.",
  "Previous-Year Questions": "Previous-year questions, topic-tagged, will appear here once published.",
  "Solutions": "Step-by-step solutions will appear here once published.",
  "Practice Tests": "Timed practice tests for this chapter will appear here once published.",
};
export default function ChapterView({ cls, slug, chapter }: { cls: ClassLevel; slug: string; chapter: string }) {
  const s = subjectBySlug(slug)!;
  const [tab, setTab] = useState<string>("Overview");
  const { bookmarks, toggleBookmark } = useStore();
  const href = `/classes/${cls}/subjects/${slug}/chapters/${chapter}`;
  const saved = bookmarks.some(b => b.href === href);
  const isPreview = chapter === "preview";
  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-36 sm:px-6">
      <Link href={`/classes/${cls}/subjects/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] transition-opacity duration-150 hover:opacity-70"><ArrowLeft size={15} aria-hidden className="text-[var(--muted)]" /> {s.name}</Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">Class {cls} · {s.name} · {SESSIONS[0]}</p>
          <h1 className="mt-2 font-display text-[length:var(--type-display)] text-[var(--fg)]">{isPreview ? "Chapter preview" : chapter.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--muted)]"><Lock size={13} aria-hidden /> Learning material for this chapter is not published yet.</p>
        </div>
        <button onClick={() => toggleBookmark({ title: `${s.name} chapter · Class ${cls}`, href, kind: "Chapter" })} className="btn-ghost text-sm" aria-pressed={saved}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? "Bookmarked" : "Bookmark chapter"}</button>
      </div>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Chapter sections">
        {CHAPTER_TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-full border px-4 py-2.5 text-sm font-medium transition-colors duration-150 ${tab === t ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"}`}>{t}</button>)}
      </div>
      <div className="mt-4" role="tabpanel">
        <EmptyState title={`${tab} — coming soon`} body={TAB_BODY[tab]} />
      </div>
    </section>
  );
}
