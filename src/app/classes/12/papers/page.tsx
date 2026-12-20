import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ChevronRight, FileText, Library } from "lucide-react";
import { getPapers, getThumbDims } from "@/lib/notes";
import { formatBytes, formatPages, paperSubjectHref } from "@/lib/notes-format";
import { fileTypeDescription } from "@/lib/file-types";
import Breadcrumbs from "@/components/notes/Breadcrumbs";
import BackLink from "@/components/notes/BackLink";
import FileCard from "@/components/notes/FileCard";

export const metadata: Metadata = {
  title: "Class 12 previous year papers with worked answers — CS",
  description: "Free Class 12 board question papers with worked answers for Accountancy, Business Studies, Economics, English Core and Information Technology. Preview or download each PDF. No account needed.",
};

export default function PapersOverviewPage() {
  const { index, subjects } = getPapers();
  const totalFiles = subjects.reduce((n, s) => n + s.years.reduce((m, y) => m + y.files.length, 0), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Class 12", href: "/classes/12" }, { label: "Previous year papers" }]} />
      <div className="mt-3">
        <BackLink href="/classes/12">Back to Class 12</BackLink>
      </div>

      <header className="mt-5 max-w-3xl">
        <p className="eyebrow">Class 12 · Previous year papers</p>
        <h1 className="mt-2 font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">Previous year papers</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
          Class 12 board question papers, each with its worked answers. Pick a subject to see every year, newest first. Every file can be
          previewed and downloaded as it is — no account needed.
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Library size={15} aria-hidden /> {subjects.length} subjects
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden /> {totalFiles} files
          </span>
        </p>
      </header>

      {index && (
        <section className="mt-10" aria-labelledby="papers-index-heading">
          <h2 id="papers-index-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
            Papers index
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            The index PDF for this papers library lists every subject, year and file.
          </p>
          <div className="mt-5 max-w-3xl">
            <FileCard
              file={{
                id: index.id,
                type: "Index",
                filename: index.filename,
                bytes: index.bytes,
                pages: index.pages,
              }}
              labelName="Class 12 previous year papers"
              description={fileTypeDescription("Index")}
              thumb={getThumbDims(index.id)}
            />
          </div>
        </section>
      )}

      <section className="mt-12" aria-labelledby="paper-subjects-heading">
        <h2 id="paper-subjects-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
          Subjects
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {subjects.map((subject) => {
            const fileCount = subject.years.reduce((n, y) => n + y.files.length, 0);
            const bytes = subject.years.reduce((n, y) => n + y.files.reduce((m, f) => m + f.bytes, 0), 0);
            const years = subject.years.map((y) => y.year).join(", ");
            return (
              <Link
                key={subject.slug}
                href={paperSubjectHref(subject.slug)}
                className="card group flex flex-col justify-between gap-4 p-5 transition-colors duration-150 hover:border-[var(--line-strong)] sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold text-[var(--fg)]">{subject.name}</h3>
                  <ChevronRight size={18} strokeWidth={1.8} aria-hidden className="mt-1 shrink-0 text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
                </div>
                <div>
                  <p className="text-sm text-[var(--muted)]">
                    {subject.years.length} {subject.years.length === 1 ? "year" : "years"}: {years}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {fileCount} files · {formatPages(subject.years.reduce((n, y) => n + y.files.reduce((m, f) => m + f.pages, 0), 0))} · {formatBytes(bytes)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="card mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="font-semibold text-[var(--fg)]">Looking for notes?</p>
        <Link href="/classes/12" className="btn-ghost !min-h-11 !text-sm">
          All Class 12 subjects <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
