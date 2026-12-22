"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";

export default function Bookmarks() {
  const { bookmarks, toggleBookmark } = useStore();
  return (
    <div>
      <h1 className="font-semibold leading-tight text-[length:var(--type-title)] text-[var(--fg)]">Bookmarks</h1>
      <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Subjects and chapters you save, in one list.</p>
      <div className="mt-6">
        {bookmarks.length === 0 ? (
          <EmptyState title="Nothing bookmarked yet" body="Open any subject page and press the bookmark button. Saved items will collect here." cta="Browse subjects" href="/classes/11" />
        ) : (
          <ul className="dash-panel divide-y divide-[var(--line)] overflow-hidden">
            {bookmarks.map((b) => (
              <li key={b.id} className="flex min-h-16 items-center justify-between gap-4 px-5 py-3">
                <Link href={b.href} className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium text-[var(--fg)]">{b.title}</span>
                  <span className="block text-[15px] text-[var(--muted)]">{b.kind} - saved <span className="tabular-nums">{new Date(b.createdAt).toLocaleDateString("en-IN")}</span></span>
                </Link>
                <button
                  onClick={() => toggleBookmark({ title: b.title, href: b.href, kind: b.kind })}
                  aria-label={`Remove ${b.title}`}
                  className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]"
                >
                  <Trash2 size={18} strokeWidth={1.6} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
