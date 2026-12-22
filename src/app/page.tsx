import Link from "next/link";
import type { Metadata } from "next";
import { CLASS_LEVELS, getClass } from "@/lib/notes";

export const metadata: Metadata = {
  title: "CS | Notes for Class 11 and 12 commerce",
  description:
    "Accountancy, Business Studies, Economics, English Core, Information Technology, Entrepreneurship and Informatics Practices, chapter by chapter for Class 11 and 12.",
};

export default function Home() {
  const classes = CLASS_LEVELS.map((cls) => ({ cls, summary: getClass(cls)! }));

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
      <section aria-labelledby="home-heading">
        <h1 id="home-heading" className="font-display text-[36px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--fg)] sm:text-[52px]">
          Notes for Class 11 and 12 commerce
        </h1>
        <p className="mt-5 max-w-[65ch] text-[18px] leading-[1.6] text-[var(--muted)] sm:text-[20px]">
          Accountancy, Business Studies, Economics, English Core, Information Technology, Entrepreneurship and Informatics Practices,
          chapter by chapter. Each chapter has notes, a quick revision sheet, MCQs, short and long answers and a practice test.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link href="/classes/11" className="btn-primary">
            Browse Class 11 notes
          </Link>
          <Link href="/classes/12" className="btn-ghost">
            Browse Class 12 notes
          </Link>
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:mt-16 sm:grid-cols-2 sm:gap-6" aria-label="Classes">
        {classes.map(({ cls }) => (
          <Link
            key={cls}
            href={`/classes/${cls}`}
            className="card group flex min-h-[88px] items-center justify-between gap-4 p-6 transition-colors duration-150 hover:border-[var(--line-strong)]"
          >
            <span className="font-display text-[26px] font-semibold leading-tight text-[var(--fg)]">Class {cls}</span>
            <span className="inline-flex items-center gap-2 text-[18px] font-medium text-[var(--fg)]">
              Open
              <span aria-hidden="true" className="text-[var(--muted)] transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}