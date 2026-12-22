import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CLASS_LEVELS, chapterDescription, getChapter, manifest } from "@/lib/notes";
import { classHref, downloadHref, downloadLabel, previewHref, subjectHref, visibleTypeLabel } from "@/lib/notes-format";
import Breadcrumbs from "@/components/Breadcrumbs";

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

export async function generateMetadata({ params }: { params: Promise<{ cls: string; slug: string; chapter: string }> }): Promise<Metadata> {
  const { cls, slug, chapter } = await params;
  const found = getChapter(cls, slug, chapter);
  if (!found) return { title: "Chapter not found | CS" };
  const description = chapterDescription(cls, slug, chapter);
  return {
    title: `${found.chapter.name} | Class ${cls} ${found.subject.name} | CS`,
    description: description || `Files for ${found.chapter.name}, Class ${cls} ${found.subject.name}.`,
  };
}

export default async function ChapterPage({ params }: { params: Promise<{ cls: string; slug: string; chapter: string }> }) {
  const { cls, slug, chapter: chapterSlug } = await params;
  const found = getChapter(cls, slug, chapterSlug);
  if (!found) notFound();
  const { chapter } = found;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: `Class ${cls}`, href: classHref(cls) },
          { label: found.subject.name, href: subjectHref(cls, slug) },
          { label: chapter.name },
        ]}
      />
      <header>
        <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">{chapter.name}</h1>
        {chapter.missing.length > 0 ? (
          <p className="mt-4 max-w-[65ch] text-[16px] leading-[1.6] text-[var(--muted)]">
            This chapter is not complete yet. Still missing: {chapter.missing.join(", ")}.
          </p>
        ) : null}
      </header>

      <ul className="list-card mt-6">
        {chapter.files.map((file) => {
          const typeLabel = visibleTypeLabel(file.filename, file.type);
          return (
            <li key={file.id} className="list-row">
              <div className="file-row">
                <div className="min-w-0 flex-1">
                  {typeLabel ? <span className="mb-1 block text-[15px] font-medium text-[var(--muted)]">{typeLabel}</span> : null}
                  <a href={previewHref(file.id)} target="_blank" rel="noopener noreferrer" className="file-name inline-block">
                    {file.filename}
                  </a>
                </div>
                <a href={downloadHref(file.id)} download aria-label={downloadLabel(file.filename)} className="btn-download shrink-0">
                  Download
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}