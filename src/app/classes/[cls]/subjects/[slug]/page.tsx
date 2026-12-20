import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, ChevronRight, FileText, Library } from "lucide-react";
import {
  CLASS_LEVELS,
  chapterDescription,
  chapterTypes,
  getClass,
  getPaperSubject,
  getSubject,
  getThumbDims,
  isPartialSubject,
  manifest,
  subjectSections,
} from "@/lib/notes";
import {
  chapterFilesLabel,
  chapterHref,
  formatBytes,
  formatPages,
  paperSubjectHref,
  subjectChapterLabel,
} from "@/lib/notes-format";
import { fileTypeDescription } from "@/lib/file-types";
import Breadcrumbs from "@/components/notes/Breadcrumbs";
import BackLink from "@/components/notes/BackLink";
import FileCard from "@/components/notes/FileCard";
import FileTypeIcon from "@/components/notes/FileTypeIcon";

export function generateStaticParams() {
  const params: { cls: string; slug: string }[] = [];
  for (const cls of CLASS_LEVELS) {
    for (const subject of manifest.classes[cls].subjects) {
      if (subject.chapters.length > 0) params.push({ cls, slug: subject.slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ cls: string; slug: string }> }): Promise<Metadata> {
  const { cls, slug } = await params;
  const found = getSubject(cls, slug);
  if (!found) return { title: "Subject not found — CS" };
  const { subject } = found;
  return {
    title: `Class ${cls} ${subject.name} notes, PDFs and index — CS`,
    description: `Free Class ${cls} ${subject.name} PDF notes: ${subject.chapterCount} chapters, ${subject.fileCount} files. Preview or download any file. No account needed.`,
  };
}

export default async function SubjectPage({ params }: { params: Promise<{ cls: string; slug: string }> }) {
  const { cls, slug } = await params;
  const found = getSubject(cls, slug);
  if (!found) notFound();
  const { subject } = found;
  const summary = getClass(cls);
  if (!summary) notFound();

  const partial = isPartialSubject(subject);
  const sections = subjectSections(subject);
  const hasBooks = Boolean(subject.sections && subject.sections.length > 0);
  const papers = cls === "12" ? getPaperSubject(cls, subject.slug) : null;
  const totalPages = subject.chapters.reduce((n, c) => n + c.files.reduce((m, f) => m + f.pages, 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: `Class ${cls}`, href: `/classes/${cls}` },
          { label: subject.name },
        ]}
      />
      <div className="mt-3">
        <BackLink href={`/classes/${cls}`}>Back to Class {cls} subjects</BackLink>
      </div>

      <header className="mt-5">
        <p className="eyebrow">Class {cls} · Subject library</p>
        <h1 className="mt-2 font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">{subject.name}</h1>
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden /> {subjectChapterLabel(subject.chapterCount, subject.expectedChapterCount)}
            {partial ? <span className="text-[var(--muted)]"> (of {subject.expectedChapterCount} in the index)</span> : null}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden /> {subject.fileCount} files
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Library size={15} aria-hidden /> {formatPages(totalPages)} · {formatBytes(subject.bytes)}
          </span>
        </p>
        {partial && (
          <p className="mt-5 max-w-3xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed text-[var(--fg-2)]">
            Only {subject.chapterCount === 1 ? "the first chapter" : `the first ${subject.chapterCount} chapters`} written so far {subject.chapterCount === 1 ? "is" : "are"} published here. The rest of the chapters declared in the subject index are not written yet, so they are not listed. More chapters are coming for this subject.
          </p>
        )}
      </header>

      {subject.index && (
        <section className="mt-10" aria-labelledby="index-heading">
          <h2 id="index-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
            Start with the index
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            This is the subject index PDF. It lists every chapter and the files each chapter contains. It is also the first download below.
          </p>
          <div className="mt-5 max-w-3xl">
            <FileCard
              file={{
                id: subject.index.id,
                type: "Index",
                filename: subject.index.filename,
                bytes: subject.index.bytes,
                pages: subject.index.pages,
              }}
              labelName={`${subject.name} (Class ${cls} index)`}
              description={fileTypeDescription("Index")}
              thumb={getThumbDims(subject.index.id)}
            />
          </div>
        </section>
      )}

      {papers && (
        <section className="mt-8">
          <Link
            href={paperSubjectHref(subject.slug)}
            className="card group flex flex-wrap items-center justify-between gap-4 p-5 transition-colors duration-150 hover:border-[var(--line-strong)]"
          >
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--fg)]">Class 12 {subject.name} previous year papers</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {papers.years.length} {papers.years.length === 1 ? "year" : "years"} · {papers.years.reduce((n, y) => n + y.files.length, 0)} files · question papers with worked answers
              </p>
            </div>
            <span className="btn-ghost !min-h-11 !text-sm">
              Open papers <ArrowRight size={16} aria-hidden />
            </span>
          </Link>
        </section>
      )}

      <section className="mt-12" aria-labelledby="chapters-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="chapters-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
              {hasBooks ? `Sections in Class ${cls} ${subject.name}` : "Chapters"}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {hasBooks
                ? "Chapters are listed in the order they appear in the subject index, grouped by book."
                : "Chapters are listed in the order they appear in the subject index."}
            </p>
          </div>
          <Link href="/search" className="btn-ghost !min-h-11 !text-sm">
            Search all notes
          </Link>
        </div>

        {hasBooks ? (
          <div className="mt-6 space-y-10">
            {sections.map((section) => (
              <div key={section.name}>
                <h3 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display text-xl font-semibold text-[var(--fg)]">
                  {section.name}
                  <span className="text-sm font-normal text-[var(--muted)]">
                    {section.chapters.length} {section.chapters.length === 1 ? "chapter" : "chapters"}
                  </span>
                </h3>
                <ChapterList cls={cls} subjectSlug={subject.slug} chapters={section.chapters} />
              </div>
            ))}
          </div>
        ) : (
          <ChapterList cls={cls} subjectSlug={subject.slug} chapters={sections[0]?.chapters || []} />
        )}
      </section>

      <div className="card mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="font-semibold text-[var(--fg)]">More in Class {cls}</p>
        <Link href={`/classes/${cls}`} className="btn-ghost !min-h-11 !text-sm">
          All Class {cls} subjects <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function ChapterList({
  cls,
  subjectSlug,
  chapters,
}: {
  cls: string;
  subjectSlug: string;
  chapters: ReturnType<typeof subjectSections>[number]["chapters"];
}) {
  if (chapters.length === 0) return null;
  return (
    <ol className="mt-4 grid gap-3">
      {chapters.map((chapter) => {
        const expected = chapter.expectedTypes?.length || 0;
        const types = chapterTypes(chapter);
        const description = chapterDescription(cls, subjectSlug, chapter.slug);
        return (
          <li key={chapter.slug}>
            <Link
              href={chapterHref(cls, subjectSlug, chapter.slug)}
              className="card group flex items-start gap-4 p-4 transition-colors duration-150 hover:border-[var(--line-strong)] sm:items-center sm:p-5"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--fill)] text-sm font-semibold tabular-nums text-[var(--fg-2)]" aria-hidden>
                {chapter.order}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-semibold leading-snug text-[var(--fg)]">{chapter.name}</span>
                {description ? <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)]">{description}</span> : null}
                <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[var(--muted)]">
                  <span className={chapter.files.length < expected ? "pill" : "font-medium text-[var(--fg-2)]"}>
                    {chapterFilesLabel(chapter.files.length, expected)}
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    {types.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 text-xs">
                        <FileTypeIcon type={t} size={13} /> {t}
                      </span>
                    ))}
                  </span>
                </span>
              </span>
              <ChevronRight size={18} strokeWidth={1.8} aria-hidden className="mt-1 shrink-0 text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5 sm:mt-0" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
