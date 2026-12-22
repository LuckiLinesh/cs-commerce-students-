"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
  { key: "page-papers", label: "PYQs", sub: "Class 12 question papers with worked answers", href: "/classes/12/papers" },
  { key: "page-dashboard", label: "Dashboard", sub: "Your account pages", href: "/dashboard" },
  { key: "page-planner", label: "Study planner", sub: "Plan study and revision", href: "/dashboard/planner" },
  { key: "page-notes", label: "My notes", sub: "Personal notes", href: "/dashboard/notes" },
  { key: "page-bookmarks", label: "Bookmarks", sub: "Saved items", href: "/dashboard/bookmarks" },
  { key: "page-settings", label: "Settings", sub: "Profile and preferences", href: "/dashboard/settings" },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(true);
  const [q, setQ] = useState("");
  const router = useRouter();
  const { index, error } = useNotesIndex(open);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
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
    const pages = PAGES.filter((page) => !needle || `${page.label} ${page.sub}`.toLowerCase().includes(needle));
    if (!needle) return pages.slice(0, 9);
    const subjects: PaletteResult[] = index
      ? index.subjects
          .filter((subject) => subject.name.toLowerCase().includes(needle))
          .map((subject) => ({
            key: `subject-${subject.cls}-${subject.slug}`,
            label: subject.name,
            sub: `Class ${subject.cls}, ${subject.chapters} ${subject.chapters === 1 ? "chapter" : "chapters"}, ${subject.files} files`,
            href: subjectHref(subject.cls, subject.slug),
          }))
      : [];
    const chapters: PaletteResult[] = index
      ? searchNotes(index, q, EMPTY_FILTERS).results.slice(0, 6).map(({ chapter, files }) => ({
          key: `chapter-${chapter.id}`,
          label: chapter.name,
          sub: `Class ${chapter.cls}, ${chapter.subjectName}${chapter.book ? `, ${chapter.book}` : ""}, ${files.length} matching ${files.length === 1 ? "file" : "files"}`,
          href: chapterHref(chapter.cls, chapter.subject, chapter.slug),
        }))
      : [];
    const ordered = [
      ...subjects,
      ...chapters.filter((chapter) => !subjects.some((subject) => subject.label.toLowerCase() === chapter.label.toLowerCase())),
      ...pages,
    ];
    const seen = new Set<string>();
    return ordered.filter((result) => (seen.has(result.key) ? false : (seen.add(result.key), true))).slice(0, 9);
  }, [q, index]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-4 pt-20 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search"
      onClick={() => setOpen(false)}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]" onClick={(event) => event.stopPropagation()}>
        <div className="flex min-h-14 items-center gap-2 border-b border-[var(--line)] px-4 py-2">
          <input
            autoFocus
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search chapters, subjects and files"
            className="min-h-11 w-full min-w-0 bg-transparent text-base text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
            aria-label="Search"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-base font-medium text-[var(--fg)] hover:bg-[var(--fill)]"
          >
            Close
          </button>
        </div>
        <div className="max-h-[60vh] overflow-auto p-2" aria-live="polite">
          {q.trim() && !index && !error ? <p className="px-4 py-8 text-center text-base text-[var(--muted)]">Loading search</p> : null}
          {error ? <p className="px-4 py-8 text-center text-base text-[var(--fg)]">{error}</p> : null}
          {index || !q.trim() || error ? (
            results.length === 0 ? (
              <div className="px-4 py-8 text-center text-base text-[var(--muted)]">
                <p>Nothing found for &ldquo;{q.trim()}&rdquo;. Check the spelling or try fewer words.</p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push("/search");
                  }}
                  className="link-quiet mt-3 inline-flex min-h-11 items-center text-base"
                >
                  Open full search
                </button>
              </div>
            ) : (
              results.map((result) => (
                <button
                  key={result.key}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    router.push(result.href);
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left hover:bg-[var(--fill)]"
                >
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-[var(--fg)]">{result.label}</span>
                    <span className="block text-[15px] text-[var(--muted)]">{result.sub}</span>
                  </span>
                </button>
              ))
            )
          ) : null}
        </div>
        <p className="border-t border-[var(--line)] px-5 py-3 text-[15px] text-[var(--muted)]">
          Press Ctrl + K to open search. Search looks at real chapter, subject and file names.
        </p>
      </div>
    </div>
  );
}
