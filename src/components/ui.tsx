"use client";
import Link from "next/link";
import { ArrowRight, Bookmark, BookmarkCheck, ChevronRight } from "lucide-react";
import type { SubjectDef } from "@/lib/types";
import { useStore } from "@/lib/store";
export function EmptyState({ title, body, cta, href }: { title: string; body: string; cta?: string; href?: string }) {
  return (
    <div className="dash-panel px-6 py-8">
      <h3 className="text-base font-medium text-[var(--fg)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">{body}</p>
      {cta && href && <Link href={href} className="dash-btn-secondary mt-5 text-sm">{cta} <ArrowRight size={16} strokeWidth={1.5} /></Link>}
    </div>
  );
}
/**
 * One subject card everywhere: name, one short line, chevron. No category pill.
 * `card` is a whole-card link for grids; `ledger` is a row with a bookmark toggle.
 */
export function SubjectCard({ s, cls, index, variant = "card" }: { s: SubjectDef; cls?: string; index?: number; variant?: "card" | "ledger" }) {
  const { bookmarks, toggleBookmark } = useStore();
  const href = `/classes/${cls || s.classes[0]}/subjects/${s.slug}`;
  const saved = bookmarks.some(b => b.href === href);
  if (variant === "ledger") {
    return (
      <article className="flex items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-[var(--fill)] sm:px-6">
        {index !== undefined && <span className="w-7 shrink-0 text-sm text-[var(--muted)] tabular-nums">{String(index + 1).padStart(2, "0")}</span>}
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-medium text-[var(--fg)]">{s.name}</h3>
          <p className="mt-0.5 truncate text-sm text-[var(--muted)]">{s.blurb}</p>
        </div>
        <Link href={href} aria-label={`Open ${s.name}`} className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--fill-strong)] hover:text-[var(--fg)] lg:min-h-9 lg:min-w-9">
          <ChevronRight size={18} strokeWidth={1.8} aria-hidden />
        </Link>
        <button aria-label={saved ? "Remove bookmark" : "Bookmark subject"} aria-pressed={saved} onClick={() => toggleBookmark({ title: s.name, href, kind: "Subject" })} className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full transition-colors duration-150 hover:bg-[var(--fill-strong)] lg:min-h-9 lg:min-w-9 ${saved ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}>
          {saved ? <BookmarkCheck size={17} strokeWidth={1.6} /> : <Bookmark size={17} strokeWidth={1.6} />}
        </button>
      </article>
    );
  }
  return (
    <Link href={href} className="dash-panel group flex h-full items-center justify-between gap-4 p-5 transition-colors duration-150 hover:border-[var(--line-strong)]">
      <span className="min-w-0">
        <h3 className="font-display text-lg font-semibold text-[var(--fg)]">{s.name}</h3>
        <span className="mt-1 block truncate text-sm text-[var(--muted)]">{s.blurb}</span>
      </span>
      <ChevronRight size={18} strokeWidth={1.8} aria-hidden className="shrink-0 text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );
}
