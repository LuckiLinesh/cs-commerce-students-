"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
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
  previewHref,
  subjectHref,
} from "@/lib/notes-format";

function toggle(current: string | null, value: string): string | null {
  return current === value ? null : value;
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
  const resultCount = output ? output.results.length : 0;
  const fileCount = output ? output.results.reduce((n, r) => n + r.files.length, 0) : 0;

  return (
    <div>
      <div className="card p-4 sm:p-6">
        <label htmlFor="notes-search-input" className="label">
          Search chapters, subjects and files
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="notes-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a chapter, subject or file name"
            autoComplete="off"
            className="input min-w-0 flex-1"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} className="btn-ghost">
              Clear
            </button>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-base text-[var(--fg)]">
            {error} Please refresh the page to try again.
          </p>
        ) : null}

        {!index && !error ? (
          <p className="mt-4 text-base text-[var(--muted)]" role="status">
            Loading search.
          </p>
        ) : null}

        {index && output ? (
          <div className="mt-6 space-y-5">
            <fieldset>
              <legend className="text-base font-semibold text-[var(--fg)]">Class</legend>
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
                      Class {cls} ({output.facets.class[cls] || 0})
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-base font-semibold text-[var(--fg)]">Subject</legend>
              <p className="mt-1 text-[15px] text-[var(--muted)]">Counts show matching chapters in each subject.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {subjectOptions.map((s) => (
                  <button
                    key={s.cls + s.slug}
                    type="button"
                    className="chip"
                    aria-pressed={filters.subject === s.slug}
                    onClick={() => setFilters((f) => ({ ...f, subject: toggle(f.subject, s.slug), chapter: null }))}
                  >
                    {s.name} ({s.count})
                  </button>
                ))}
                {started && subjectOptions.length === 0 ? (
                  <span className="text-base text-[var(--muted)]">No subjects match yet.</span>
                ) : null}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-base font-semibold text-[var(--fg)]">File type</legend>
              <p className="mt-1 text-[15px] text-[var(--muted)]">Counts show matching chapters with each file type.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {typeOptions.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="chip"
                    aria-pressed={filters.type === type}
                    onClick={() => setFilters((f) => ({ ...f, type: toggle(f.type, type) }))}
                  >
                    {type} ({output.facets.fileType[type] || 0})
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-base font-semibold text-[var(--fg)]">Chapter</legend>
              <p className="mt-1 text-[15px] text-[var(--muted)]">
                Counts show matching files in each chapter. Choose a subject or type to shorten the list.
              </p>
              {!started ? (
                <p className="mt-2 text-base text-[var(--muted)]">Search or choose a filter to see chapter options.</p>
              ) : output.chapterOptions.length === 0 ? (
                <p className="mt-2 text-base text-[var(--muted)]">No chapter matches the current text and filters.</p>
              ) : (
                <div className="mt-2 flex max-h-64 flex-wrap gap-2 overflow-y-auto rounded-xl border border-[var(--line)] p-2">
                  {output.chapterOptions.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="chip"
                      aria-pressed={filters.chapter === c.id}
                      onClick={() => setFilters((f) => ({ ...f, chapter: toggle(f.chapter, c.id) }))}
                    >
                      {c.label} ({c.count})
                    </button>
                  ))}
                </div>
              )}
            </fieldset>

            {active ? (
              <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="btn-ghost">
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {index && output ? (
        <div className="mt-8" aria-live="polite">
          {!started ? (
            <div className="card p-6">
              <h2 className="font-display text-[22px] font-semibold text-[var(--fg)]">Search by name</h2>
              <p className="mt-2 max-w-[65ch] text-[18px] leading-[1.6] text-[var(--muted)]">
                Search looks at real chapter names, subject names, file names and file types. Type the words as they appear, or choose a
                class, subject or file type above.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link href="/classes/11" className="btn-ghost">
                  Browse Class 11
                </Link>
                <Link href="/classes/12" className="btn-ghost">
                  Browse Class 12
                </Link>
              </div>
            </div>
          ) : resultCount === 0 ? (
            <div className="card p-6">
              <h2 className="font-display text-[22px] font-semibold text-[var(--fg)]">No results</h2>
              <p className="mt-2 max-w-[65ch] text-[18px] leading-[1.6] text-[var(--muted)]">
                Nothing matches {trimmed ? `"${trimmed}"` : "these filters"}
                {active ? " with the selected filters" : ""}. Check the spelling, try fewer words, or clear the filters.
              </p>
            </div>
          ) : (
            <>
              <p className="text-base text-[var(--muted)]">
                {resultCount} {resultCount === 1 ? "chapter" : "chapters"}, {fileCount} {fileCount === 1 ? "file" : "files"}.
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
        <p className="text-[15px] font-medium text-[var(--muted)]">
          Class {chapter.cls} |{" "}
          <Link href={subjectHref(chapter.cls, chapter.subject)} className="underline underline-offset-4 hover:text-[var(--fg)]">
            {chapter.subjectName}
          </Link>
          {chapter.book ? ` | ${chapter.book}` : ""}
        </p>
        <h2 className="mt-1 font-display text-[22px] font-semibold leading-snug text-[var(--fg)]">
          <Link href={chapterHref(chapter.cls, chapter.subject, chapter.slug)} className="hover:underline hover:underline-offset-4">
            {chapter.name}
          </Link>
        </h2>

        <ul className="list-card mt-4">
          {files.map((file) => (
            <li key={file.id} className="list-row">
              <div className="file-row">
                <div className="min-w-0 flex-1">
                  <a href={previewHref(file.id)} target="_blank" rel="noopener noreferrer" className="file-name inline-block">
                    {file.filename}
                  </a>
                </div>
                <a href={downloadHref(file.id)} download aria-label={downloadLabel(file.filename)} className="btn-download shrink-0">
                  Download
                </a>
              </div>
            </li>
          ))}
        </ul>
      </article>
    </li>
  );
}