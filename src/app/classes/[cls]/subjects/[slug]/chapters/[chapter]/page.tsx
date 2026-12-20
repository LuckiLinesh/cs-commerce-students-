import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, FileText } from "lucide-react";
import {
  CLASS_LEVELS,
  chapterDescription,
  chapterTypes,
  getChapter,
  getThumbDims,
  manifest,
  missingTypes,
} from "@/lib/notes";
import { chapterFilesLabel, chapterHref, formatPages, subjectHref } from "@/lib/notes-format";
import { fileTypeDescription } from "@/lib/file-types";
import Breadcrumbs from "@/components/notes/Breadcrumbs";
import BackLink from "@/components/notes/BackLink";
import BookmarkButton from "@/components/notes/BookmarkButton";
import ChapterTabs, { type ChapterTabFile } from "@/components/notes/ChapterTabs";

export function generateStaticParams() {
  const params: { cls: string; slug: string; chapter: string }[] = [];
  for (const cls of CLASS_LEVELS) {
    for (const subject of manifest.classes[cls].subjects) {
      for (const chapter of subject.chapters) {
        if (chapter.files.length > 0) params.push({ cls, slug: subject.slug, chapter: chapter.slug });
      }
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cls: string; slug: string; chapter: string }>;
}): Promise<Metadata> {
  const { cls, slug, chapter } = await params;
  const found = getChapter(cls, slug, chapter);
  if (!found) return { title: "Chapter not found — CS" };
  const description = chapterDescription(cls, slug, chapter);
  return {
    title: `${found.chapter.name} — Class ${cls} ${found.subject.name} notes — CS`,
    description: description || `Free Class ${cls} ${found.subject.name} PDFs for ${found.chapter.name}: ${found.chapter.files.length} files to preview or download.`,
  };
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ cls: string; slug: string; chapter: string }>;
}) {
  const { cls, slug, chapter: chapterSlug } = await params;
  const found = getChapter(cls, slug, chapterSlug);
  if (!found) notFound();
  const { subject, chapter, book } = found;

  const description = chapterDescription(cls, slug, chapter.slug);
  const types = chapterTypes(chapter);
  const missing = missingTypes(chapter);
  const expected = chapter.expectedTypes?.length || 0;
  const incomplete = missing.length > 0 || (expected > 0 && chapter.files.length < expected);
  const nameForLabels = book ? `${chapter.name} (${book})` : chapter.name;

  const tabFiles: ChapterTabFile[] = chapter.files.map((file) => ({
    id: file.id,
    type: file.type,
    filename: file.filename,
    bytes: file.bytes,
    pages: file.pages,
    description: fileTypeDescription(file.type),
    thumb: getThumbDims(file.id),
  }));

  const totalPages = chapter.files.reduce((n, f) => n + f.pages, 0);
  const pagePath = chapterHref(cls, subject.slug, chapter.slug);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: `Class ${cls}`, href: `/classes/${cls}` },
          { label: subject.name, href: subjectHref(cls, subject.slug) },
          { label: chapter.name },
        ]}
      />
      <div className="mt-3">
        <BackLink href={subjectHref(cls, subject.slug)}>Back to {subject.name}</BackLink>
      </div>

      <header className="mt-5">
        <p className="eyebrow">
          Class {cls} · {subject.name}
          {book ? ` · ${book}` : ""}
        </p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <h1 className="max-w-3xl break-words font-display text-[length:var(--type-display)] leading-[1.08] text-[var(--fg)]">
            {chapter.name}
          </h1>
          <BookmarkButton title={chapter.name} href={pagePath} kind="chapter" />
        </div>
        {description ? (
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[var(--fg-2)]">{description}</p>
        ) : null}
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden /> {chapterFilesLabel(chapter.files.length, expected)} in this chapter
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden /> {formatPages(totalPages)} in total
          </span>
        </p>
        {incomplete && (
          <p className="mt-5 max-w-3xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed text-[var(--fg-2)]">
            This chapter is not finished yet: {chapterFilesLabel(chapter.files.length, expected || chapter.files.length + missing.length)} are here and more files are coming.
          </p>
        )}
      </header>

      <ChapterTabs chapterName={nameForLabels} files={tabFiles} types={types} missing={missing} />
    </div>
  );
}
