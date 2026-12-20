"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileText, Search, X } from "lucide-react";
import { useNotesIndex } from "@/lib/use-notes-index";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  searchNotes,
  type SearchFilters,
  type SearchResult,
} from "@/lib/search";
import {
  chapterHref,
  downloadHref,
  downloadLabel,
  formatBytes,
  formatPages,
  subjectHref,
} from "@/lib/notes-format";

function toggle(current: string | null, value: string): string | null {
  return current === value ? null : value;
}

function countLabel(count: number): string {
  return `${count}`;
}

export default function SearchExplorer() {
  const { index, error } = useNotesIndex(true);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);

  const output = useMemo(() => (index ? searchNotes(index, query, filters) : null), [index, query, filters]);

  const active = hasActiveFilters(filters);
  const trimmed = query.trim();
  const started = trimmed.length > 0 || active;

  const subjectOptions = useMemo(() => {
    if (!index || !output) return [];
    return index.subjects
      .map((s) => ({ ...s, count: output.facets.subject[s.slug] || 0 }))
      .filter((s) => !started || output.facets.subject[s.slug] !== undefined || filters.subject === s.slug);
  }, [index, output, started, filters.subject]);

  const typeOptions = index ? index.fileTypes : [];

  return (
    <div>
      <div className="card p-4 sm:p-6">
        <label htmlFor="notes-search-input" className="label">
          Search chapters, subjects and files
        </label>
        <div className="flex items-center gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface-2)] px-4 focus-within:border-[var(--accent)]">
          <Search size={19} className="shrink-0 text-[var(--muted)]" aria-hidden />
          <input
            id="notes-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try a chapter name, subject or file name"
            autoComplete="off"
            className="min-h-12 w-full min-w-0 bg-transparent text-base text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search text"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]"
            >
              <X size={17} aria-hidden />
            </button>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-sm text-[var(--danger)]">
            {error} Please refresh the page to try again.
          </p>
        ) : null}

        {!index && !error ? (
          <p className="mt-4 text-sm text-[var(--muted)]" role="status">
            Loading the search index…
          </p>
        ) : null}

        {index && output ? (
          <div className="mt-5 space-y-5">
            <fieldset>
              <legend className="text-sm font-semibold text-[var(--fg-2)]">Class</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["11", "12"] as const).map((cls) => {
                  const pressed = filters.cls === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      className="chip"
                      aria-pressed={pressed}
                      onClick={() => setFilters((f) => ({ ...f, cls: toggle(f.cls, cls), subject: null, chapter: null }))}
                    >
                      Class {cls} <span className="chip-count">({countLabel(output.facets.class[cls] || 0)})</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-[var(--fg-2)]">Subject</legend>
              <p className="mt-1 text-xs text-[var(--muted)]">Counts are the number of matching chapters in each subject.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {subjectOptions.map((s) => (
                  <button
                    key={s.cls + s.slug}
                    type="button"
                    className="chip"
                    aria-pressed={filters.subject === s.slug}
                    onClick={() => setFilters((f) => ({ ...f, subject: toggle(f.subject, s.slug), chapter: null }))}
                  >
                    {s.name} <span className="text-[var(--muted)]">· Class {s.cls}</span>{" "}
                    <span className="chip-count">({s.count})</span>
                  </button>
                ))}
                {started && subjectOptions.length === 0 ? (
                  <span className="text-sm text-[var(--muted)]">No subjects match yet.</span>
                ) : null}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-[var(--fg-2)]">File type</legend>
              <p className="mt-1 text-xs text-[var(--muted)]">Counts are the number of matching chapters that contain that file type.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {typeOptions.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="chip"
                    aria-pressed={filters.type === type}
                    onClick={() => setFilters((f) => ({ ...f, type: toggle(f.type, type) }))}
                  >
                    {type} <span className="chip-count">({output.facets.fileType[type] || 0})</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-[var(--fg-2)]">Chapter</legend>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Counts are the number of matching files in that chapter. Only chapters matching the text and other filters are listed.
              </p>
              {output.chapterOptions.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--muted)]">No chapter matches the current text and filters.</p>
              ) : (
                <div className={`mt-2 flex flex-wrap gap-2 ${output.chapterOptions.length > 8 ? "max-h-56 overflow-y-auto rounded-xl border border-[var(--line)] p-2" : ""}`}>
                  {output.chapterOptions.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="chip"
                      aria-pressed={filters.chapter === c.id}
                      onClick={() => setFilters((f) => ({ ...f, chapter: toggle(f.chapter, c.id) }))}
                    >
                      {c.label} <span className="text-[var(--muted)]">· {c.subjectName}</span>{" "}
                      <span className="chip-count">({c.count})</span>
                    </button>
                  ))}
                </div>
              )}
            </fieldset>

            {active ? (
              <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="btn-quiet !min-h-10 -ml-2 text-sm">
                <X size={15} aria-hidden /> Clear filters
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {index && output ? (
        <div className="mt-8" aria-live="polite">
          {!started ? (
            <div className="card p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-[var(--fg)]">Start typing, or pick a filter</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
                Search looks at real chapter names, subject names, file names and file types. It does not guess abbreviations, so
                typing <strong className="font-semibold text-[var(--fg-2)]">brs</strong> will not find Bank Reconciliation Statement —
                type the words as they appear.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/classes/11" className="btn-ghost !min-h-11 !text-sm">
                  Browse Class 11
                </Link>
                <Link href="/classes/12" className="btn-ghost !min-h-11 !text-sm">
                  Browse Class 12
                </Link>
              </div>
            </div>
          ) : output.results.length === 0 ? (
            <div className="card p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-[var(--fg)]">No chapter or file matches</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
                Nothing in the library matches {trimmed ? <strong className="font-semibold text-[var(--fg-2)]">“{trimmed}”</strong> : "these filters"}
                {active ? " with the selected filters" : ""}. Check the spelling, try fewer words, or browse all notes by class:
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/classes/11" className="btn-primary !min-h-11 !text-sm">
                  Class 11 notes
                </Link>
                <Link href="/classes/12" className="btn-primary !min-h-11 !text-sm">
                  Class 12 notes
                </Link>
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm text-[var(--muted)]">
                {output.results.length} {output.results.length === 1 ? "chapter" : "chapters"}{" "}
                {trimmed ? <>match “{trimmed}”</> : "match the selected filters"}
                {output.results.length !== 1 ? "" : ""}. Showing matching files with a download for each.
              </p>
              <ol className="mt-4 grid gap-4">
                {output.results.map((result) => (
                  <ChapterResult key={result.chapter.id} result={result} />
                ))}
              </ol>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ChapterResult({ result }: { result: SearchResult }) {
  const { chapter, files } = result;
  return (
    <li>
      <article className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--muted)]">
              Class {chapter.cls} · {chapter.subjectName}
              {chapter.book ? ` · ${chapter.book}` : ""}
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold leading-snug text-[var(--fg)]">
              <Link href={chapterHref(chapter.cls, chapter.subject, chapter.slug)} className="link-quiet">
                {chapter.name}
              </Link>
            </h2>
          </div>
          <Link
            href={chapterHref(chapter.cls, chapter.subject, chapter.slug)}
            className="btn-ghost !min-h-11 shrink-0 !px-4 !text-sm"
            aria-label={`Open chapter ${chapter.name}`}
          >
            Open chapter
          </Link>
        </div>

        <ul className="mt-4 grid gap-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-3"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <FileText size={16} aria-hidden className="mt-1 shrink-0 text-[var(--muted)]" />
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-[var(--fg)]">{file.filename}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {file.type} · PDF · {formatPages(file.pages)} · {formatBytes(file.bytes)}
                  </p>
                </div>
              </div>
              <a
                href={downloadHref(file.id)}
                download
                aria-label={downloadLabel(file.type, chapter.name, file.bytes)}
                className="btn-ghost !min-h-11 shrink-0 !px-4 !text-sm"
              >
                <Download size={15} aria-hidden /> Download
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-xs text-[var(--muted)]">
          Subject: <Link href={subjectHref(chapter.cls, chapter.subject)} className="link-quiet">{chapter.subjectName}</Link>
          {chapter.missing.length > 0 ? ` · This chapter is not finished yet: ${chapter.files.length} of ${chapter.expected} files are here.` : ""}
        </p>
      </article>
    </li>
  );
}
