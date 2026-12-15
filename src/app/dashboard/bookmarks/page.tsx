"use client";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
export default function Bookmarks() {
  const { bookmarks, toggleBookmark } = useStore();
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><Bookmark size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Bookmarks</h1>
      <p className="mt-2 text-sm text-[#a3a9b8]">Subjects and chapters you save, in one list</p>
      <div className="mt-6">
        {bookmarks.length === 0 ? <EmptyState title="Nothing bookmarked yet" body="Open any subject page and tap the bookmark icon. Saved items will collect here" cta="Browse subjects" href="/classes/11" />
          : <ul className="dash-panel divide-y divide-white/[0.06] overflow-hidden">{bookmarks.map(b => (
            <li key={b.id} className="flex h-14 items-center justify-between gap-4 px-5">
              <Link href={b.href} className="min-w-0"><span className="block truncate text-sm font-medium text-[#eef0f5]">{b.title}</span><span className="text-xs text-[#8b95a7]">{b.kind} · saved <span className="tabular-nums">{new Date(b.createdAt).toLocaleDateString("en-IN")}</span></span></Link>
              <button onClick={() => toggleBookmark({ title: b.title, href: b.href, kind: b.kind })} aria-label={`Remove ${b.title}`} className="grid min-h-11 min-w-11 place-items-center rounded-md lg:min-h-9 lg:min-w-9 text-[#8b95a7] transition-colors duration-150 hover:text-[#eef0f5]"><Trash2 size={16} strokeWidth={1.5} /></button>
            </li>))}</ul>}
      </div>
    </div>
  );
}
