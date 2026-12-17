"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, BookOpen, CalendarDays, FlaskConical, GraduationCap, NotebookPen, Search, ShieldCheck, Sparkles, Target, Trophy, Wand2, ChevronDown, Bot, FileText, Layers } from "lucide-react";
import { SUBJECTS } from "@/lib/subjects";
import { SubjectCard } from "@/components/ui";
import { LogoMark } from "@/components/Logo";

const CrystalScene = dynamic(() => import("@/components/CrystalScene"), {
  ssr: false,
  loading: () => <div data-hero-visual className="grid h-full place-items-center"><LogoMark size={120} /></div>,
});

const ease = [0.32, 0.72, 0, 1] as const;
const fade = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.45, ease } };

const FEATURES = [
  { icon: BookOpen, t: "One page per chapter", d: "Notes, definitions, formulas, MCQs, answers, case studies and previous-year questions are organised together — released subject by subject." },
  { icon: CalendarDays, t: "Planner & revision calendar", d: "Plan study and revision sessions and see them on your own calendar. Your plan lives in your account." },
  { icon: NotebookPen, t: "Personal notes & bookmarks", d: "Jot your own notes and bookmark subjects and chapters to revisit in one tap from your dashboard." },
  { icon: Search, t: "Instant search", d: "Press Ctrl + K to jump to any subject or page. Chapter search lights up as content is added." },
  { icon: Target, t: "Progress that stays honest", d: "No invented percentages. Progress appears only as you actually study chapters." },
  { icon: ShieldCheck, t: "Student-safe by design", d: "Protected accounts, role-based access, and an admin area students cannot enter." },
];

const FUTURE = [
  { icon: FlaskConical, t: "Accountancy Practice Lab", d: "Formats and numerical practice tools." },
  { icon: Layers, t: "Economics Graph Studio", d: "Interactive diagrams and graphs." },
  { icon: Bot, t: "AI Study Assistant", d: "Planned — not in v1." },
  { icon: FileText, t: "PYQ Explorer", d: "Previous-year questions, topic-wise." },
  { icon: Trophy, t: "Mock Examinations", d: "Timed papers with solutions." },
  { icon: Sparkles, t: "Flashcards & spaced repetition", d: "Revision Centre, flashcards and analytics later." },
];

const FAQS = [
  { q: "Which classes and subjects does CS cover?", a: "Class 11 and Class 12 commerce. CS carries nine subjects: English Core, Accountancy, Business Studies, Economics, Information Technology, Informatics Practices, Entrepreneurship, Mathematics and Applied Mathematics." },
  { q: "Is study content available right now?", a: "This first release is the complete platform: accounts, onboarding, dashboards, subject and chapter pages, planner, notes, bookmarks and admin. Chapter content (notes, MCQs, PYQs, solutions) is added next, subject by subject — pages show a clear empty state until then." },
  { q: "How do I choose my subjects?", a: "During sign-up onboarding you pick your class, academic session and subjects. You can change them any time in Settings, and your dashboard updates instantly." },
  { q: "Is CS affiliated with CBSE?", a: "No. CS is an independent learning platform built around the CBSE Class 11–12 commerce curriculum. Subject codes shown (802, 065) are the published CBSE codes." },
];

export default function Home() {
  const [faq, setFaq] = useState(0);
  const [q, setQ] = useState("");
  const shown = SUBJECTS.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-32 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-40">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
          <span className="badge"><Sparkles size={13} aria-hidden /> For Class 11 &amp; 12 commerce students</span>
          <h1 className="mt-5 font-display text-[2.6rem] font-bold leading-[1.04] tracking-[-0.035em] text-[var(--fg)] sm:text-6xl xl:text-[4.4rem]">
            Commerce,<br />beautifully <span className="text-[var(--accent)]">organised.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            Accountancy, Business Studies, Economics, English Core, Mathematics and more — one calm workspace for your subjects, planner, notes and revision.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary">Start learning <ArrowRight size={17} aria-hidden /></Link>
            <Link href="/classes/11" className="btn-ghost">Explore subjects</Link>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-2.5 text-sm text-[var(--muted)]">
            <span className="inline-flex items-center gap-2"><GraduationCap className="text-[var(--accent)]" size={17} aria-hidden /> Class 11 &amp; 12</span>
            <span className="inline-flex items-center gap-2"><BookOpen className="text-[var(--accent)]" size={17} aria-hidden /> Nine subjects</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck className="text-[var(--accent)]" size={17} aria-hidden /> Free to start</span>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.08 }} className="relative mx-auto aspect-[4/3] w-full max-w-[620px]">
          <CrystalScene className="absolute inset-0" />
          <div className="glass animate-floaty absolute left-0 top-4 rounded-2xl px-4 py-3 sm:left-2">
            <p className="eyebrow !text-[10px]">Class 12</p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--fg)]">Macroeconomics-ready</p>
          </div>
          <div className="glass animate-floaty absolute bottom-6 right-0 rounded-2xl px-4 py-3 [animation-delay:1.2s] sm:right-2">
            <p className="eyebrow !text-[10px]">Accountancy</p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--fg)]">Practice Lab soon</p>
          </div>
          <div className="glass absolute bottom-1 left-3 flex items-center gap-3 rounded-2xl px-4 py-3">
            <LogoMark size={32} />
            <div><p className="text-sm font-semibold text-[var(--fg)]">Your dashboard</p><p className="text-xs text-[var(--muted)]">Subjects · planner · notes</p></div>
          </div>
        </motion.div>
      </section>

      {/* CLASS ENTRY */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          {(["11", "12"] as const).map((c) => (
            <motion.div key={c} {...fade} className="card group relative overflow-hidden p-7 transition-shadow duration-200 hover:shadow-[var(--shadow-2)]">
              <p className="eyebrow">Class {c}</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[var(--fg)]">{c === "11" ? "Build your foundation" : "Go board-ready"}</h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--muted)]">
                {c === "11" ? "Statistics, microeconomics, accountancy basics and more — your first year of commerce, organised from day one." : "Macroeconomics, Indian Economic Development and board-focused subjects — organised for the year that counts."}
              </p>
              <Link href={`/classes/${c}`} className="btn-primary relative mt-6 !min-h-11 !text-sm">Enter Class {c} <ArrowRight size={16} aria-hidden /></Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SUBJECTS */}
      <section id="subjects" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-6">
        <motion.div {...fade} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Subject library</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">Every commerce subject.<br className="hidden sm:block" /> One home.</h2>
          </div>
          <label className="surface flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5">
            <Search size={16} className="text-[var(--muted)]" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects…" className="w-44 bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none" aria-label="Search subjects" />
          </label>
        </motion.div>
        {shown.length === 0 ? (
          <p className="card mt-8 p-8 text-center text-[var(--muted)]">No subject matches “{q}”.</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((s) => <SubjectCard key={s.slug} s={s} />)}
          </div>
        )}
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <motion.div {...fade} className="max-w-2xl">
          <p className="eyebrow">Built for the study day</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">Everything in its place.</h2>
        </motion.div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <motion.article key={f.t} {...fade} className="card p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><f.icon size={20} aria-hidden /></span>
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--fg)]">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{f.d}</p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* DASHBOARD PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div {...fade} className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="eyebrow">Student dashboard</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">Your class, subjects and plan — at a glance.</h2>
            <p className="mt-4 leading-relaxed text-[var(--muted)]">After onboarding, your dashboard shows only your subjects, your planner, bookmarks and notes. Until content arrives, everything is honestly empty — no fake progress, ever.</p>
            <Link href="/signup" className="btn-ghost mt-6 !min-h-11 !text-sm">Create your dashboard <ArrowRight size={15} aria-hidden /></Link>
          </div>
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--line)] px-5 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 text-xs text-[var(--muted)]">cs / dashboard — preview</span>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-[var(--surface-2)] p-4"><p className="eyebrow !text-[10px]">Welcome back</p><p className="mt-1 text-sm font-semibold text-[var(--fg)]">Pick your class to begin</p><p className="mt-1 text-xs text-[var(--muted)]">Onboarding takes under a minute.</p></div>
              <div className="rounded-2xl bg-[var(--surface-2)] p-4"><p className="eyebrow !text-[10px]">Study progress</p><p className="mt-1 text-sm text-[var(--muted)]">No activity yet — progress will appear here as you study.</p></div>
              <div className="rounded-2xl bg-[var(--surface-2)] p-4"><p className="eyebrow !text-[10px]">Planner</p><p className="mt-1 text-sm text-[var(--muted)]">Add your first study session.</p></div>
              <div className="rounded-2xl bg-[var(--surface-2)] p-4"><p className="eyebrow !text-[10px]">Bookmarks</p><p className="mt-1 text-sm text-[var(--muted)]">Saved subjects will live here.</p></div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ABOUT + FUTURE */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <motion.article {...fade} className="card p-7">
            <Wand2 className="text-[var(--accent)]" size={24} aria-hidden />
            <h2 className="mt-4 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)] sm:text-3xl">About CS</h2>
            <p className="mt-3 leading-relaxed text-[var(--muted)]">CS — Commerce Students — exists for one reason: Class 11 and 12 commerce students deserve the same calm, considered workspace that professionals get. This release ships the full platform; teachers and the CS team then add real notes, questions and solutions inside it, chapter by chapter.</p>
          </motion.article>
          <motion.article {...fade} className="card p-7">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)]">Coming after v1</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {FUTURE.map((f) => (
                <li key={f.t} className="flex gap-3">
                  <f.icon className="mt-0.5 shrink-0 text-[var(--accent)]" size={19} aria-hidden />
                  <span><span className="block text-sm font-semibold text-[var(--fg)]">{f.t}</span><span className="text-xs leading-relaxed text-[var(--muted)]">{f.d}</span></span>
                </li>
              ))}
            </ul>
          </motion.article>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-28 px-4 py-16 sm:px-6">
        <p className="eyebrow text-center">FAQ</p>
        <h2 className="mt-2 text-center font-display text-3xl font-bold tracking-[-0.025em] text-[var(--fg)] sm:text-4xl">Questions, answered</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className="card overflow-hidden">
              <button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i} className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-[15px] font-semibold text-[var(--fg)]">
                {f.q}
                <ChevronDown className={`shrink-0 text-[var(--muted)] transition-transform duration-200 ease-out ${faq === i ? "rotate-180" : ""}`} size={18} aria-hidden />
              </button>
              <AnimatePresence initial={false}>
                {faq === i && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease }} className="overflow-hidden px-6 pb-5 text-sm leading-relaxed text-[var(--muted)]">
                    {f.a}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
        <div className="card mt-14 rounded-[28px] p-8 text-center">
          <LogoMark size={52} className="mx-auto" />
          <h2 className="mt-4 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--fg)] sm:text-3xl">Ready to study smarter?</h2>
          <p className="mt-2 text-[var(--muted)]">Create your free CS account and pick your class and subjects.</p>
          <Link href="/signup" className="btn-primary mt-6">Get started — it’s free <ArrowRight size={16} aria-hidden /></Link>
        </div>
      </section>
    </div>
  );
}
