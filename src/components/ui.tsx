"use client";
import Link from "next/link";
import { ArrowRight, Bookmark, BookmarkCheck, ChevronRight } from "lucide-react";
import type { SubjectDef } from "@/lib/types";
import { categoryLabel } from "@/lib/subjects";
import { useStore } from "@/lib/store";
export function EmptyState({ title, body, cta, href }: { title: string; body: string; cta?: string; href?: string }) {
  return (
    <div className="dash-panel px-6 py-8">
      <h3 className="text-base font-medium text-[#eef0f5]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#a3a9b8]">{body}</p>
      {cta && href && <Link href={href} className="dash-btn-secondary mt-5 text-sm">{cta} <ArrowRight size={16} strokeWidth={1.5} /></Link>}
    </div>
  );
}
const meta = (s: SubjectDef) => `${s.optional ? "Optional · " : ""}${categoryLabel(s.category)}${s.code ? ` · Code ${s.code}` : ""} · Classes ${s.classes.join(", ")}`;
export function SubjectCard({ s, cls, index, variant = "card" }: { s: SubjectDef; cls?: string; index?: number; variant?: "card" | "ledger" }) {
  const { bookmarks, toggleBookmark } = useStore();
  const href = `/classes/${cls || s.classes[0]}/subjects/${s.slug}`;
  const saved = bookmarks.some(b => b.href === href);
  const bookmarkBtn = (
    <button aria-label={saved ? "Remove bookmark" : "Bookmark subject"} aria-pressed={saved} onClick={() => toggleBookmark({ title: s.name, href, kind: "Subject" })} className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-md transition-colors duration-150 lg:min-h-9 lg:min-w-9 ${saved ? "text-[#39C6F4]" : "text-[#8b95a7] hover:text-[#eef0f5]"}`}>
      {saved ? <BookmarkCheck size={16} strokeWidth={1.5} /> : <Bookmark size={16} strokeWidth={1.5} />}
    </button>
  );
  const openLink = (
    <Link href={href} className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[#eef0f5] transition-colors duration-150 hover:text-white lg:min-h-9">Open subject <ChevronRight size={14} strokeWidth={2} className="text-[#8b95a7]" /></Link>
  );
  if (variant === "ledger") {
    return (
      <article className="flex items-start gap-4 px-5 py-5 transition-colors duration-150 hover:bg-white/[0.02] sm:px-6">
        {index !== undefined && <span className="w-8 shrink-0 pt-0.5 text-sm text-[#8b95a7] tabular-nums">{String(index + 1).padStart(2, "0")}</span>}
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#8b95a7]">{meta(s)}</p>
          <h3 className="mt-1 text-base font-medium text-[#eef0f5]">{s.name}</h3>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#a3a9b8]">{s.blurb}</p>
          {openLink}
        </div>
        {bookmarkBtn}
      </article>
    );
  }
  return (
    <article className="dash-panel group flex h-full flex-col p-5 transition-colors duration-150 hover:border-white/[0.14]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-[#8b95a7]">{meta(s)}</p>
        {bookmarkBtn}
      </div>
      <h3 className="mt-2 text-base font-medium text-[#eef0f5]">{s.name}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#a3a9b8]">{s.blurb}</p>
      {openLink}
    </article>
  );
}
