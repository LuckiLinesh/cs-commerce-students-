import Link from "next/link";
import type { Metadata } from "next";
import { getPapers } from "@/lib/notes";
import { paperSubjectHref } from "@/lib/notes-format";

export const metadata: Metadata = {
  title: "PYQs | Class 12 question papers with worked answers | CS",
  description: "Class 12 PYQs for Accountancy, Business Studies, Economics, English Core and Information Technology, with worked answers.",
};

export default function PapersOverviewPage() {
  const { subjects } = getPapers();

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">PYQs</h1>
      <ul className="mt-6 grid gap-3">
        {subjects.map((subject) => (
          <li key={subject.slug}>
            <Link
              href={paperSubjectHref(subject.slug)}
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