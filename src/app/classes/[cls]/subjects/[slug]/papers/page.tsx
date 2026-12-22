import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPaperSubject, manifest } from "@/lib/notes";
import { downloadHref, downloadLabel, previewHref, visibleTypeLabel } from "@/lib/notes-format";

export function generateStaticParams() {
  return (manifest.papers?.subjects || [])
    .filter((s) => s.years.length > 0)
    .map((s) => ({ cls: "12", slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ cls: string; slug: string }> }): Promise<Metadata> {
  const { cls, slug } = await params;
  const subject = getPaperSubject(cls, slug);
  if (!subject) return { title: "PYQs not found | CS" };
  return {
    title: `${subject.name} PYQs | Class 12 | CS`,
    description: `Class 12 ${subject.name} PYQs with worked answers.`,
  };
}

const typeOrder = (type: string) => (type === "Question Paper" ? 0 : type === "Worked Answers" ? 1 : 2);

export default async function PaperSubjectPage({ params }: { params: Promise<{ cls: string; slug: string }> }) {
  const { cls, slug } = await params;
  const subject = getPaperSubject(cls, slug);
  if (!subject) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">
        {subject.name} PYQs
      </h1>
      <div className="mt-7 space-y-9">
        {subject.years.map((year) => (
          <section key={year.year} aria-labelledby={`year-${year.year}`}>
            <h2 id={`year-${year.year}`} className="font-display text-[24px] font-semibold leading-snug text-[var(--fg)] sm:text-[26px]">
              {year.year}
            </h2>
            <ul className="list-card mt-4">
              {year.files
                .slice()
                .sort((a, b) => typeOrder(a.type) - typeOrder(b.type))
                .map((file) => {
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
          </section>
        ))}
      </div>
    </div>
  );
}