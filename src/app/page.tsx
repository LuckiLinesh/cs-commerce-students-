import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  GraduationCap,
  Library,
  NotebookPen,
  Search,
  ShieldCheck,
} from "lucide-react";
import { CLASS_LEVELS, getClass, manifest } from "@/lib/notes";
import { formatBytes, subjectChapterLabel } from "@/lib/notes-format";
import { LogoMark } from "@/components/Logo";
import HomeHeroVisual from "@/components/HomeHeroVisual";

export const metadata: Metadata = {
  title: "CS — Free Class 11 & 12 Commerce Notes and Papers",
  description:
    "Free Class 11 and Class 12 commerce PDF notes, chapter-wise files and Class 12 previous year papers with worked answers. Preview or download every file. No account needed.",
};

const STEPS = [
  {
    icon: GraduationCap,
    title: "Pick your class",
    body: "Open Class 11 or Class 12 and choose a subject. Every subject library starts with its index PDF, which lists every chapter and file in it.",
  },
  {
    icon: BookOpen,
    title: "Open a chapter",
    body: "Chapters are listed in the order they appear in the subject index. Each chapter shows the files it actually has, with its real file names.",
  },
  {
    icon: Download,
    title: "Preview or download",
    body: "Preview a file before downloading it. Download saves the exact PDF with its real name — no re-saving, no watermark and no account.",
  },
  {
    icon: Search,
    title: "Search by real names",
    body: "Use Search or press Ctrl + K to find a chapter, subject or file by its name, then filter by class, subject, file type and chapter.",
  },
];

export default function Home() {
  const classes = CLASS_LEVELS.map((cls) => ({ cls, summary: getClass(cls)! }));
  const totalChapters = classes.reduce((n, c) => n + c.summary.chapterCount, 0);
  const totalFiles = classes.reduce((n, c) => n + c.summary.fileCount, 0);
  const totalSubjects = classes.reduce((n, c) => n + c.summary.subjects.length, 0);
  const papers = manifest.papers;
  const paperFiles = (papers?.subjects || []).reduce((n, s) => n + s.years.reduce((m, y) => m + y.files.length, 0), 0);
  const catalogueOnly = classes.flatMap((c) => c.summary.catalogueOnly.map((e) => ({ cls: c.cls, name: e.name })));

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-32 sm:px-6 md:pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-40">
        <div>
          <h1 className="font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">
            Commerce,
            <br />
            beautifully organised.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            Free PDF notes for Class 11 and Class 12 commerce students — Accountancy, Business Studies, Economics, English Core, Information
            Technology and more, organised by subject and chapter.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/classes/11" className="btn-primary">
              Browse Class 11 notes <ArrowRight size={17} aria-hidden />
            </Link>
            <Link href="/classes/12" className="btn-ghost">
              Browse Class 12 notes
            </Link>
          </div>
          <nav aria-label="Library links" className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-medium text-[var(--fg)]">
            <Link href="#classes" className="link-quiet">
              All notes
            </Link>
            <span className="text-[var(--muted)]" aria-hidden>
              /
            </span>
            <Link href="/classes/12/papers" className="link-quiet">
              Previous year papers
            </Link>
            <span className="text-[var(--muted)]" aria-hidden>
              /
            </span>
            <Link href="#start-here" className="link-quiet">
              Start here
            </Link>
          </nav>
          <p className="mt-5 flex items-center gap-2 text-sm font-medium text-[var(--fg-2)]">
            <ShieldCheck size={17} aria-hidden className="text-[var(--muted)]" /> Every file is free. No account needed.
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Library size={15} aria-hidden /> {totalSubjects} subject libraries
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={15} aria-hidden /> {totalChapters} chapters
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText size={15} aria-hidden /> {totalFiles} PDF files
            </span>
          </p>
        </div>
        <div className="relative mx-auto aspect-[4/3] w-full max-w-[620px]">
          <HomeHeroVisual className="absolute inset-0" />
        </div>
      </section>

      {/* CLASSES */}
      <section id="classes" className="section mx-auto max-w-7xl scroll-mt-28 px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {classes.map(({ cls, summary }) => (
            <article key={cls} className="card flex flex-col p-6 sm:p-7">
              <h2 className="font-display text-[length:var(--type-title)] text-[var(--fg)]">Class {cls}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
                {summary.subjects.length} {summary.subjects.length === 1 ? "subject library" : "subject libraries"} · {summary.chapterCount}{" "}
                {summary.chapterCount === 1 ? "chapter" : "chapters"} · {summary.fileCount} files · {formatBytes(summary.bytes)}
              </p>
              <ul className="mt-4 grid gap-1.5 text-sm text-[var(--fg-2)]">
                {summary.subjects.map((subject) => (
                  <li key={subject.slug} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span>{subject.name}</span>
                    <span className="text-[var(--muted)]">
                      {subjectChapterLabel(subject.chapterCount, subject.expectedChapterCount)} · {subject.fileCount} files
                    </span>
                  </li>
                ))}
              </ul>
              {summary.catalogueOnly.length > 0 && (
                <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                  {summary.catalogueOnly.map((e) => e.name).join(" and ")} {summary.catalogueOnly.length === 1 ? "is" : "are"} in the Class {cls}{" "}
                  catalogue with no chapters published yet.
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-3 pt-1">
                <Link href={`/classes/${cls}`} className="btn-ghost !min-h-11 !text-sm">
                  Open Class {cls} <ArrowRight size={16} aria-hidden />
                </Link>
                {cls === "12" && paperFiles > 0 && (
                  <Link href="/classes/12/papers" className="btn-quiet !min-h-11 !text-sm">
                    Previous year papers
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
        {catalogueOnly.length > 0 && (
          <p className="mt-4 text-sm text-[var(--muted)]">
            {catalogueOnly.map((e) => `Class ${e.cls} ${e.name}`).join(" and ")} have no chapters published yet, so they are not linked to an
            empty page.
          </p>
        )}
      </section>

      {/* START HERE */}
      <section id="start-here" className="section mx-auto max-w-7xl scroll-mt-28 px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="eyebrow">Start here</p>
          <h2 className="mt-2 font-display text-[length:var(--type-title)] text-[var(--fg)]">How to use the notes library</h2>
          <p className="mt-3 leading-relaxed text-[var(--muted)]">
            Everything on CS follows the same simple path: class, then subject, then chapter, then the PDF you need. Here is how to get to any
            file in four steps.
          </p>
        </div>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2">
          {STEPS.map((step, i) => (
            <li key={step.title} className="card p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--fill)] text-[var(--muted)]">
                  <step.icon size={20} aria-hidden />
                </span>
                <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                  <span className="mr-1.5 tabular-nums text-[var(--muted)]">{i + 1}.</span>
                  {step.title}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-sm leading-relaxed text-[var(--fg-2)] sm:flex sm:items-center sm:justify-between sm:gap-6">
          <p>
            Looking for board papers? Class 12 previous year papers each include the question paper and worked answers, newest first.
          </p>
          <Link href="/classes/12/papers" className="btn-ghost mt-4 shrink-0 !min-h-11 !text-sm sm:mt-0">
            Open papers <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      {/* ACCOUNT */}
      <section className="section mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <article className="card p-6 sm:p-7">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--fill)] text-[var(--muted)]">
              <NotebookPen size={20} aria-hidden />
            </span>
            <h2 className="mt-4 font-display text-[length:var(--type-title)] text-[var(--fg)]">A free account is optional</h2>
            <p className="mt-3 leading-relaxed text-[var(--muted)]">
              You do not need an account to read, preview or download any file. If you want a personal workspace, a free CS account adds your
              dashboard, study planner, personal notes and bookmarks.
            </p>
            <Link href="/signup" className="btn-ghost mt-5 !min-h-11 !text-sm">
              Create a free account <ArrowRight size={15} aria-hidden />
            </Link>
          </article>
          <article className="card p-6 sm:p-7">
            <h2 className="font-display text-[length:var(--type-title)] text-[var(--fg)]">What is in the library</h2>
            <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-[var(--fg-2)]">
              <li className="flex gap-3">
                <BookOpen size={18} aria-hidden className="mt-0.5 shrink-0 text-[var(--muted)]" />
                <span>
                  <strong className="font-semibold text-[var(--fg)]">{totalChapters} chapters</strong> across {totalSubjects} subject libraries in Class 11 and Class 12.
                </span>
              </li>
              <li className="flex gap-3">
                <FileText size={18} aria-hidden className="mt-0.5 shrink-0 text-[var(--muted)]" />
                <span>
                  <strong className="font-semibold text-[var(--fg)]">{totalFiles} chapter and index PDFs</strong>: notes, quick revision, definitions, formula sheets, MCQs, short answers, long answers and practice tests — whichever exist for each chapter.
                </span>
              </li>
              <li className="flex gap-3">
                <CalendarDays size={18} aria-hidden className="mt-0.5 shrink-0 text-[var(--muted)]" />
                <span>
                  <strong className="font-semibold text-[var(--fg)]">{paperFiles} Class 12 paper PDFs</strong> with question papers and worked answers, newest first.
                </span>
              </li>
            </ul>
          </article>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="section mx-auto max-w-3xl scroll-mt-28 px-4 sm:px-6">
        <h2 className="text-center font-display text-[length:var(--type-title)] text-[var(--fg)]">Questions, answered</h2>
        <div className="mt-8 space-y-3">
          {[
            {
              q: "Which classes and subjects does CS cover?",
              a: `CS carries free PDF notes for Class 11 and Class 12 commerce. ${totalSubjects} subject libraries have chapters published. Class 11 Entrepreneurship and Informatics Practices have 1 chapter so far; Class 12 Entrepreneurship and Informatics Practices are in the catalogue with no chapters published yet.`,
            },
            {
              q: "Is every file free, and do I need an account?",
              a: "Every file is free and no account is needed to preview or download it. An account only adds personal tools: your dashboard, planner, notes and bookmarks.",
            },
            {
              q: "Are the downloads the original files?",
              a: "Yes. Download saves the PDF exactly as it is in the library — the same pages and the same real file name, with nothing added, re-saved or converted. Previews are separate from downloads.",
            },
            {
              q: "Why do some chapters show fewer files than others?",
              a: "Where the index lists a file that is not written yet, the chapter shows only the files that exist and says how many are still to come. There are no placeholder downloads and nothing is listed unless the file is really there.",
            },
            {
              q: "Is CS affiliated with CBSE?",
              a: "No. CS is an independent learning platform built around the CBSE Class 11 and 12 commerce curriculum. Subject codes shown (802, 065) are the published CBSE codes.",
            },
          ].map((f) => (
            <details key={f.q} className="card group overflow-hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-left text-[15px] font-semibold text-[var(--fg)] [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="shrink-0 text-[var(--muted)] transition-transform duration-200 ease-out group-open:rotate-180" size={18} aria-hidden />
              </summary>
              <p className="px-6 pb-5 text-sm leading-relaxed text-[var(--muted)]">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="card mt-14 p-8 text-center">
          <LogoMark size={52} className="mx-auto" />
          <h2 className="mt-4 font-display text-[length:var(--type-title)] text-[var(--fg)]">Ready to study?</h2>
          <p className="mt-2 text-[var(--muted)]">Every note and paper is free to open. Start with your class.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/classes/11" className="btn-primary !min-h-11 !text-sm">
              Class 11 notes
            </Link>
            <Link href="/classes/12" className="btn-ghost !min-h-11 !text-sm">
              Class 12 notes
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
