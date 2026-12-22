import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CLASS_LEVELS, getSubject, manifest, subjectSections } from "@/lib/notes";
import { chapterHref, classHref } from "@/lib/notes-format";
import Breadcrumbs from "@/components/Breadcrumbs";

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
  if (!found) return { title: "Subject not found | CS" };
  return {
    title: `Class ${cls} ${found.subject.name} | CS`,
    description: `Chapters for Class ${cls} ${found.subject.name}.`,
  };
}

function ChapterRows({ cls, subjectSlug, chapters }: { cls: string; subjectSlug: string; chapters: { slug: string; name: string }[] }) {
  return (
    <ol className="list-card mt-4">
      {chapters.map((chapter) => (
        <li key={chapter.slug} className="list-row">
          <Link href={chapterHref(cls, subjectSlug, chapter.slug)} className="chapter-row">
            <span className="min-w-0 break-words">{chapter.name}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function SubjectPage({ params }: { params: Promise<{ cls: string; slug: string }> }) {
  const { cls, slug } = await params;
  const found = getSubject(cls, slug);
  if (!found) notFound();
  const { subject } = found;
  const sections = subjectSections(subject);
  const hasBooks = Boolean(subject.sections && subject.sections.length > 0);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: `Class ${cls}`, href: classHref(cls) },
    { label: subject.name },
  ];

  if (!hasBooks) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">{subject.name}</h1>
        <ChapterRows cls={cls} subjectSlug={subject.slug} chapters={sections[0]?.chapters || []} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <Breadcrumbs items={crumbs} />
      <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">{subject.name}</h1>
      <div className="mt-6 space-y-8">
        {sections.map((section) => (
          <section key={section.name} aria-labelledby={`section-${section.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
            <h2 id={`section-${section.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="font-display text-[22px] font-semibold leading-snug text-[var(--fg)] sm:text-[24px]">
              {section.name}
            </h2>
            <ChapterRows cls={cls} subjectSlug={subject.slug} chapters={section.chapters} />
          </section>
        ))}
      </div>
    </div>
  );
}