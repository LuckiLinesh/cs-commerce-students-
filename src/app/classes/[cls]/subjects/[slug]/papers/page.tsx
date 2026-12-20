import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, FileText } from "lucide-react";
import { getPaperSubject, getPapers, getThumbDims, manifest } from "@/lib/notes";
import { formatBytes, formatPages, subjectHref } from "@/lib/notes-format";
import { fileTypeDescription } from "@/lib/file-types";
import Breadcrumbs from "@/components/notes/Breadcrumbs";
import BackLink from "@/components/notes/BackLink";
import FileCard from "@/components/notes/FileCard";

export function generateStaticParams() {
  return (manifest.papers?.subjects || [])
    .filter((s) => s.years.length > 0)
    .map((s) => ({ cls: "12", slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cls: string; slug: string }>;
}): Promise<Metadata> {
  const { cls, slug } = await params;
  const subject = getPaperSubject(cls, slug);
  if (!subject) return { title: "Papers not found — CS" };
  return {
    title: `Class 12 ${subject.name} previous year papers with worked answers — CS`,
    description: `Free Class 12 ${subject.name} question papers and worked answers (${subject.years.map((y) => y.year).join(", ")}). Preview or download each PDF. No account needed.`,
  };
}

export default async function PaperSubjectPage({ params }: { params: Promise<{ cls: string; slug: string }> }) {
  const { cls, slug } = await params;
  const subject = getPaperSubject(cls, slug);
  if (!subject) notFound();
  const papersIndex = getPapers().index;
  const fileCount = subject.years.reduce((n, y) => n + y.files.length, 0);
  const totalPages = subject.years.reduce((n, y) => n + y.files.reduce((m, f) => m + f.pages, 0), 0);
  const totalBytes = subject.years.reduce((n, y) => n + y.files.reduce((m, f) => m + f.bytes, 0), 0);

  // Question Paper always before Worked Answers within a year.
  const order = (type: string) => (type === "Question Paper" ? 0 : type === "Worked Answers" ? 1 : 2);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Class 12", href: "/classes/12" },
          { label: subject.name, href: subjectHref("12", subject.slug) },
          { label: "Previous year papers" },
        ]}
      />
      <div className="mt-3">
        <BackLink href={subjectHref("12", subject.slug)}>Back to Class 12 {subject.name}</BackLink>
      </div>

      <header className="mt-5 max-w-3xl">
        <p className="eyebrow">Class 12 · {subject.name} · Previous year papers</p>
        <h1 className="mt-2 font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">
          {subject.name} previous year papers
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
          Class 12 {subject.name} board papers with worked answers, newest first. Each year has the question paper and the worked answers as
          separate PDFs.
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden /> {subject.years.length} {subject.years.length === 1 ? "year" : "years"} · {fileCount} files
          </span>
          <span>
            {formatPages(totalPages)} · {formatBytes(totalBytes)}
          </span>
        </p>
      </header>

      {papersIndex && (
        <section className="mt-10" aria-labelledby="papers-index-heading">
          <h2 id="papers-index-heading" className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
            Papers index
          </h2>
          <div className="mt-4 max-w-3xl">
            <FileCard
              file={{
                id: papersIndex.id,
                type: "Index",
                filename: papersIndex.filename,
                bytes: papersIndex.bytes,
                pages: papersIndex.pages,
              }}
              labelName="Class 12 previous year papers"
              description={fileTypeDescription("Index")}
              thumb={getThumbDims(papersIndex.id)}
            />
          </div>
        </section>
      )}

      <div className="mt-12 space-y-10">
        {subject.years.map((year) => (
          <section key={year.year} aria-labelledby={`year-${year.year}`}>
            <h2 id={`year-${year.year}`} className="font-display text-[length:var(--type-title)] text-[var(--fg)]">
              {year.year}
            </h2>
            <div className="mt-4 grid gap-4">
              {year.files
                .slice()
                .sort((a, b) => order(a.type) - order(b.type))
                .map((file) => (
                  <FileCard
                    key={file.id}
                    file={{ id: file.id, type: file.type, filename: file.filename, bytes: file.bytes, pages: file.pages }}
                    labelName={`${subject.name} ${year.year}`}
                    description={fileTypeDescription(file.type)}
                    thumb={getThumbDims(file.id)}
                  />
                ))}
            </div>
          </section>
        ))}
      </div>

      <div className="card mt-12 flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="font-semibold text-[var(--fg)]">All paper subjects</p>
        <Link href="/classes/12/papers" className="btn-ghost !min-h-11 !text-sm">
          Previous year papers <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
