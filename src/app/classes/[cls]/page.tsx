import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, ChevronRight, FileText, GraduationCap, Library } from "lucide-react";
import { CLASS_LEVELS, getClass, isClassLevel } from "@/lib/notes";
import { formatBytes, formatPages, subjectChapterLabel, subjectHref } from "@/lib/notes-format";
import Breadcrumbs from "@/components/notes/Breadcrumbs";

export function generateStaticParams() {
  return CLASS_LEVELS.map((cls) => ({ cls }));
}

export async function generateMetadata({ params }: { params: Promise<{ cls: string }> }): Promise<Metadata> {
  const { cls } = await params;
  const summary = getClass(cls);
  if (!summary) return { title: "Class not found — CS" };
  return {
    title: `Class ${cls} notes and papers — CS`,
    description: `Free Class ${cls} PDF notes for ${summary.subjects.map((s) => s.name).join(", ")}. No account needed.`,
  };
}

export default async function ClassPage({ params }: { params: Promise<{ cls: string }> }) {
  const { cls } = await params;
  if (!isClassLevel(cls)) notFound();
  const summary = getClass(cls);
  if (!summary) notFound();
  const subjectCount = summary.subjects.length;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: `Class ${cls}` }]} />

      <header className="mt-6 max-w-3xl">
        <p className="pill">
          <GraduationCap size={14} aria-hidden /> Class {cls}
        </p>
        <h1 className="mt-5 font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">Class {cls}</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
          {cls === "11"
            ? "The Class 11 PDF library: notes, revision sheets, question banks and practice tests, organised by subject and chapter."
            : "The Class 12 PDF library: notes, revision sheets, question banks, practice tests and previous year papers, organised by subject and chapter."}
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Library size={15} aria-hidden /> {subjectCount} {subjectCount === 1 ? "subject library" : "subject libraries"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden /> {summary.chapterCount} chapters
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden /> {summary.fileCount} files · {formatBytes(summary.bytes)}
          </span>
        </p>
      </header>

      <section className="mt-10" aria-labelledby="subjects-heading">
        <h2 id="subjects-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
          Subjects
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summary.subjects.map((subject) => {
            return (
              <Link
                key={subject.slug}
                href={subjectHref(cls, subject.slug)}
                className="card group flex flex-col justify-between gap-5 p-5 transition-colors duration-150 hover:border-[var(--line-strong)] sm:p-6"
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-[var(--fg)]">{subject.name}</h3>
                    <ChevronRight
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden
                      className="mt-1 shrink-0 text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                    {subject.chapters.length === 1 ? subject.chapters[0].name : `${subject.chapters.length} chapters from the subject index`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[var(--muted)]">
                  <span className="pill">{subjectChapterLabel(subject.chapterCount, subject.expectedChapterCount)}</span>
                  <span>
                    {subject.fileCount} {subject.fileCount === 1 ? "file" : "files"}
                  </span>
                  {subject.index ? (
                    <>
                      <span aria-hidden>·</span>
                      <span>{formatPages(subject.index.pages)} index</span>
                    </>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>

        {summary.catalogueOnly.length > 0 && (
          <div className="mt-8">
            <h3 className="text-sm font-medium text-[var(--muted)]">Also in the Class {cls} catalogue — no chapters published yet</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {summary.catalogueOnly.map((entry) => (
                <li
                  key={entry.name}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-dashed border-[var(--line-strong)] px-5 py-4"
                >
                  <span className="font-medium text-[var(--fg-2)]">{entry.name}</span>
                  <span className="text-sm text-[var(--muted)]">No chapters published yet</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {cls === "12" && (
        <section className="mt-12" aria-labelledby="papers-heading">
          <Link
            href="/classes/12/papers"
            className="card group flex flex-wrap items-center justify-between gap-4 p-6 transition-colors duration-150 hover:border-[var(--line-strong)]"
          >
            <div>
              <h2 id="papers-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
                Previous year papers
              </h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Class 12 board papers with worked answers, newest first.
              </p>
            </div>
            <span className="btn-ghost !min-h-11 !text-sm">
              Open papers <ArrowRight size={16} aria-hidden />
            </span>
          </Link>
        </section>
      )}

      <div className="card mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="font-semibold text-[var(--fg)]">Switch class</p>
        <nav className="segmented" aria-label="Class">
          <Link href="/classes/11" aria-current={cls === "11" ? "page" : undefined}>
            Class 11
          </Link>
          <Link href="/classes/12" aria-current={cls === "12" ? "page" : undefined}>
            Class 12
          </Link>
        </nav>
      </div>
    </div>
  );
}
