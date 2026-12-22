import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CLASS_LEVELS, getClass, isClassLevel } from "@/lib/notes";
import { subjectHref } from "@/lib/notes-format";
import Breadcrumbs from "@/components/Breadcrumbs";

export function generateStaticParams() {
  return CLASS_LEVELS.map((cls) => ({ cls }));
}

export async function generateMetadata({ params }: { params: Promise<{ cls: string }> }): Promise<Metadata> {
  const { cls } = await params;
  const summary = getClass(cls);
  if (!summary) return { title: "Class not found | CS" };
  return {
    title: `Class ${cls} | CS`,
    description: `Subjects for Class ${cls}.`,
  };
}

export default async function ClassPage({ params }: { params: Promise<{ cls: string }> }) {
  const { cls } = await params;
  if (!isClassLevel(cls)) notFound();
  const summary = getClass(cls);
  if (!summary) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: `Class ${cls}` }]} />
      <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">Class {cls}</h1>
      <ul className="mt-6 grid gap-3">
        {summary.subjects.map((subject) => (
          <li key={subject.slug}>
            <Link
              href={subjectHref(cls, subject.slug)}
              className="card group flex min-h-[64px] items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:border-[var(--line-strong)] sm:px-6"
            >
              <span className="text-[19px] font-medium leading-snug text-[var(--fg)]">{subject.name}</span>
              <span aria-hidden="true" className="shrink-0 text-[20px] leading-none text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}