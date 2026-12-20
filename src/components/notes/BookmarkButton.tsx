"use client";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useStore } from "@/lib/store";

/**
 * Bookmark toggle for signed-in students (saved to their dashboard bookmarks).
 * Signed-out readers do not see a control that would do nothing.
 */
export default function BookmarkButton({ title, href, kind }: { title: string; href: string; kind: string }) {
  const { user, bookmarks, toggleBookmark } = useStore();
  if (!user) return null;
  const saved = bookmarks.some((b) => b.href === href);
  return (
    <button
      type="button"
      onClick={() => toggleBookmark({ title, href, kind })}
      className="btn-ghost shrink-0 !min-h-11 !px-4 !text-sm"
      aria-pressed={saved}
    >
      {saved ? <BookmarkCheck size={16} aria-hidden /> : <Bookmark size={16} aria-hidden />}
      {saved ? "Bookmarked" : "Bookmark"}
    </button>
  );
}
