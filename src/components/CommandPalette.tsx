"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useNotesIndex } from "@/lib/use-notes-index";
import { EMPTY_FILTERS, searchNotes } from "@/lib/search";
import { chapterHref, subjectHref } from "@/lib/notes-format";

interface PaletteResult {
  key: string;
  label: string;
  sub: string;
  href: string;
}

const PAGES: PaletteResult[] = [
  { key: "page-search", label: "Search notes", sub: "Search every chapter, subject and file", href: "/search" },
  { key: "page-c11", label: "Class 11", sub: "Subjects and chapters", href: "/classes/11" },
  { key: "page-c12", label: "Class 12", sub: "Subjects and chapters", href: "/classes/12" },
  { key: "page-papers", label: "Previous year papers", sub: "Class 12 question papers with worked answers", href: "/classes/12/papers" },
  { key: "page-start", label: "Start here", sub: "How to use the notes library", href: "/#start-here" },
  { key: "page-dashboard", label: "Student Dashboard", sub: "Your learning home", href: "/dashboard" },
  { key: "page-planner", label: "Study Planner", sub: "Plan and revision calendar", href: "/dashboard/planner" },
  { key: "page-notes", label: "My Notes", sub: "Personal notes", href: "/dashboard/notes" },
  { key: "page-bookmarks", label: "Bookmarks", sub: "Saved items", href: "/dashboard/bookmarks" },
  { key: "page-settings", label: "Settings", sub: "Profile and preferences", href: "/dashboard/settings" },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const { index, error } = useNotesIndex(open);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("cs:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("cs:search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  const results = useMemo<PaletteResult[]>(() => {
    const needle = q.trim().toLowerCase();
    const pages = PAGES.filter((p) => !needle || (p.label + " " + p.sub).toLowerCase().includes(needle));
    if (!needle) return pages.slice(0, 9);
    const subjects: PaletteResult[] = index
      ? index.subjects
          .filter((s) => s.name.toLowerCase().includes(needle))
          .map((s) => ({
            key: `subject-${s.cls}-${s.slug}`,
            label: s.name,
            sub: `Class ${s.cls} · ${s.chapters} ${s.chapters === 1 ? "chapter" : "chapters"} · ${s.files} files`,
            href: subjectHref(s.cls, s.slug),
          }))
      : [];
    const chapters: PaletteResult[] = index
      ? searchNotes(index, q, EMPTY_FILTERS).results.slice(0, 6).map(({ chapter, files }) => ({
          key: `chapter-${chapter.id}`,
          label: chapter.name,
          sub: `Class ${chapter.cls} · ${chapter.subjectName}${chapter.book ? ` · ${chapter.book}` : ""} · ${files.length} matching ${files.length === 1 ? "file" : "files"}`,
          href: chapterHref(chapter.cls, chapter.subject, chapter.slug),
        }))
      : [];
    // Subject pages first for an exact subject name, then chapters, then app pages.
    const ordered = [
      ...subjects,
      ...chapters.filter((c) => !subjects.some((s) => s.label.toLowerCase() === c.label.toLowerCase())),
      ...pages,
    ];
    const seen = new Set<string>();
    return ordered.filter((r) => (seen.has(r.key) ? false : (seen.add(r.key), true))).slice(0, 9);
  }, [q, index]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-4 pt-24 backdrop-blur-sm dark:bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Search CS"
      onClick={() => setOpen(false)}
    >
      <div className="glass w-full max-w-xl overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" aria-hidden="true" />
        <div className="flex min-h-11 items-center gap-3 border-b border-[var(--line)] px-5 py-3">
          <Search className="text-[var(--muted)]" size={19} aria-hidden />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search chapters, subjects and files…"
            className="w-full bg-transparent text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
            aria-label="Search"
          />
          <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]">
            <X size={18} aria-hidden />
          </button>
          <kbd className="hidden rounded border border-[var(--line)] px-1.5 text-[10px] text-[var(--muted)] sm:block">ESC</kbd>
        </div>
        <div className="max-h-[360px] overflow-auto p-2" aria-live="polite">
          {q.trim() && !index && !error ? <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">Loading search…</p> : null}
          {error ? <p className="px-4 py-8 text-center text-sm text-[var(--danger)]">{error}</p> : null}
          {index || !q.trim() || error ? (
            results.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                <p>Nothing found for “{q.trim()}”. Check the spelling or try fewer words.</p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push("/search");
                  }}
                  className="link-quiet mt-3 min-h-11 text-sm"
                >
                  Open full search
                </button>
              </div>
            ) : (
              results.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push(r.href);
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors duration-150 hover:bg-[var(--fill)]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[var(--fg)]">{r.label}</span>
                    <span className="block truncate text-xs text-[var(--muted)]">{r.sub}</span>
                  </span>
                  <span className="text-[var(--muted)]" aria-hidden>
                    →
                  </span>
                </button>
              ))
            )
          ) : null}
        </div>
        <p className="border-t border-[var(--line)] px-5 py-3 text-[11px] text-[var(--muted)]">
          Tip: press Ctrl + K anywhere. Search looks at real chapter, subject and file names — no guessed abbreviations.
        </p>
      </div>
    </div>
  );
}
