"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, BookOpen, CalendarDays, FlaskConical, GraduationCap, NotebookPen, Search, ShieldCheck, Sparkles, Target, Trophy, Wand2, ChevronDown, Bot, FileText, Layers } from "lucide-react";
import { SUBJECTS } from "@/lib/subjects";
import { SubjectCard } from "@/components/ui";
import { LogoMark, AppIcon } from "@/components/Logo";
const CrystalScene = dynamic(() => import("@/components/CrystalScene"), { ssr: false, loading: () => <div className="grid h-full place-items-center"><LogoMark size={120} /></div> });
const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.55 } };
const FEATURES = [
  { icon: BookOpen, t: "Notes, PYQs & practice", d: "One chapter page for notes, quick revision, definitions, formulas, MCQs, answers, case studies, PYQs and tests — arriving subject by subject." },
  { icon: CalendarDays, t: "Planner & revision calendar", d: "Plan study and revision sessions, then see them on your own calendar. Your plan lives in your account." },
  { icon: NotebookPen, t: "Personal notes & bookmarks", d: "Jot your own notes and bookmark subjects and chapters to revisit in one tap from your dashboard." },
  { icon: Search, t: "Instant search", d: "Press Ctrl + K to jump to any subject or page. Chapter search lights up as content is added." },
  { icon: Target, t: "Progress that stays honest", d: "No fake percentages. Progress appears only as you actually study chapters." },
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
  { q: "Which classes and subjects does CS cover?", a: "Class 11 and Class 12 commerce subjects: Accountancy, Business Studies, Economics, English Core & Elective, Mathematics, Applied Mathematics, Informatics Practices, IT (802), Entrepreneurship and Marketing (812) — plus configurable subjects schools can enable, like Legal Studies, Computer Science, Psychology and AI." },
  { q: "Is study content available right now?", a: "This first release is the complete website infrastructure: accounts, onboarding, dashboards, subject and chapter pages, planner, notes, bookmarks and admin. Chapter content (notes, MCQs, PYQs, solutions) is added next, subject by subject — pages show a clear 'coming soon' state until then." },
  { q: "How do I choose my subjects?", a: "During sign-up onboarding you pick your class, academic session and subjects. You can change them any time in Settings, and your dashboard updates instantly." },
  { q: "Is CS affiliated with CBSE?", a: "No. CS is an independent learning platform built around the CBSE Class 11–12 commerce curriculum. Subject codes shown (802, 812) are the well-known skill-subject codes." },
];
export default function Home() {
  const [faq, setFaq] = useState(0); const [q, setQ] = useState("");
  const shown = SUBJECTS.filter(s => !q || s.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-36 sm:px-6 lg:grid-cols-2 lg:pt-44">
        <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-200/25 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-100"><Sparkles size={14} /> For Class 11 & 12 commerce students</span>
          <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">Learn commerce<br />like a <span className="text-grad">pro.</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">CS brings Accountancy, Business Studies, Economics, English, Maths and skill subjects into one premium, calm workspace — notes, practice, PYQs and planning, built for how you actually study.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary">Start learning <ArrowRight size={17} /></Link>
            <Link href="/classes/11" className="btn-ghost">Explore subjects</Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2"><GraduationCap className="text-cyan-300" size={17} /> Class 11 & 12</span>
            <span className="inline-flex items-center gap-2"><BookOpen className="text-cyan-300" size={17} /> 11 core subjects</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck className="text-cyan-300" size={17} /> Free to start</span>
          </div>
          <div className="mt-8 flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <AppIcon size={56} />
            <p className="text-xs leading-relaxed text-slate-400"><span className="font-bold text-white">The CS mark:</span> a C opening outward into an angular S — commerce and chart-like progress in one ligature.</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="relative mx-auto aspect-[4/3] w-full max-w-[640px]">
          <CrystalScene className="absolute inset-0" />
          <div className="glass animate-floaty absolute -left-2 top-6 rounded-2xl px-4 py-3 sm:left-2"><p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-200">Class 12</p><p className="font-display font-bold text-white">Macroeconomics-ready</p></div>
          <div className="glass animate-floaty absolute -right-2 bottom-8 rounded-2xl px-4 py-3 [animation-delay:1.2s] sm:right-4"><p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-200">Accountancy</p><p className="font-display font-bold text-white">Practice Lab soon</p></div>
          <div className="glass absolute bottom-2 left-4 flex items-center gap-3 rounded-2xl px-4 py-3"><LogoMark size={34} /><div><p className="text-sm font-bold text-white">Your dashboard</p><p className="text-xs text-slate-300">Subjects · planner · notes</p></div></div>
        </motion.div>
      </section>

      {/* CLASS ENTRY */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          {["11","12"].map(c => (
            <motion.div key={c} {...fade} className="glass group relative overflow-hidden rounded-[28px] p-7">
              <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl transition group-hover:bg-cyan-400/30" />
              <p className="relative text-sm font-bold tracking-[0.25em] text-cyan-300">CLASS {c}</p>
              <h2 className="relative mt-2 font-display text-3xl font-extrabold text-white">{c === "11" ? "Build your foundation" : "Go board-ready"}</h2>
              <p className="relative mt-3 max-w-md text-sm leading-relaxed text-slate-300">{c === "11" ? "Statistics, microeconomics, accountancy basics and more — your first year of commerce, organised from day one." : "Macroeconomics, Indian Economic Development and board-focused subjects — organised for the year that counts."}</p>
              <Link href={`/classes/${c}`} className="btn-primary relative mt-6 text-sm">Enter Class {c} <ArrowRight size={16} /></Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SUBJECTS */}
      <section id="subjects" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-6">
        <motion.div {...fade} className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold tracking-[0.25em] text-cyan-300">SUBJECT LIBRARY</p><h2 className="mt-2 font-display text-4xl font-extrabold text-white">Every commerce subject.<br className="hidden sm:block" /> One home.</h2></div>
          <label className="glass-soft flex items-center gap-2 rounded-full px-4 py-2.5"><Search size={16} className="text-cyan-300" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search subjects…" className="w-44 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none" aria-label="Search subjects" /></label>
        </motion.div>
        {shown.length === 0 ? <p className="mt-8 rounded-3xl border border-white/10 p-8 text-center text-slate-300">No subject matches “{q}”.</p> :
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map(s => <SubjectCard key={s.slug} s={s} />)}</div>}
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <motion.h2 {...fade} className="text-center font-display text-4xl font-extrabold text-white">Built around your study day</motion.h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(f => <motion.article key={f.t} {...fade} className="glass rounded-3xl p-6"><f.icon className="text-cyan-300" size={26} /><h3 className="mt-4 font-display text-lg font-bold text-white">{f.t}</h3><p className="mt-2 text-sm leading-relaxed text-slate-300">{f.d}</p></motion.article>)}
        </div>
      </section>

      {/* DASHBOARD PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div {...fade} className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div><p className="text-sm font-bold tracking-[0.25em] text-cyan-300">STUDENT DASHBOARD</p><h2 className="mt-2 font-display text-4xl font-extrabold text-white">Your class, subjects and plan — at a glance.</h2><p className="mt-4 leading-relaxed text-slate-300">After onboarding, your dashboard shows only your subjects, your planner, bookmarks and notes. Until content arrives, everything is honestly empty — no fake progress, ever.</p><Link href="/signup" className="btn-ghost mt-6 text-sm">Create your dashboard <ArrowRight size={15} /></Link></div>
          <div className="glass overflow-hidden rounded-[28px]">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /><span className="ml-3 text-xs text-slate-400">cs / dashboard — preview</span></div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-widest text-cyan-200">Welcome back</p><p className="mt-1 font-display font-bold text-white">Pick your class to begin</p><p className="mt-1 text-xs text-slate-400">Onboarding takes under a minute.</p></div>
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-widest text-cyan-200">Study progress</p><p className="mt-1 text-sm text-slate-300">No activity yet — progress will appear here as you study.</p></div>
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-widest text-cyan-200">Planner</p><p className="mt-1 text-sm text-slate-300">Add your first study session.</p></div>
              <div className="rounded-2xl bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-widest text-cyan-200">Bookmarks</p><p className="mt-1 text-sm text-slate-300">Saved subjects will live here.</p></div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ABOUT + FUTURE */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <motion.article {...fade} className="glass rounded-[28px] p-7">
            <Wand2 className="text-cyan-300" size={26} /><h2 className="mt-4 font-display text-3xl font-extrabold text-white">About CS</h2>
            <p className="mt-3 leading-relaxed text-slate-300">CS — Commerce Students — exists for one reason: Class 11 and 12 commerce students deserve the same calm, premium workspace that professionals get. This release ships the full platform infrastructure; teachers and the CS team then add real notes, questions and solutions inside it, chapter by chapter.</p>
          </motion.article>
          <motion.article {...fade} className="glass-soft rounded-[28px] p-7">
            <h2 className="font-display text-2xl font-extrabold text-white">Coming after v1</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{FUTURE.map(f => <li key={f.t} className="flex gap-3"><f.icon className="mt-0.5 shrink-0 text-cyan-300" size={19} /><span><span className="block text-sm font-bold text-white">{f.t}</span><span className="text-xs text-slate-400">{f.d}</span></span></li>)}</ul>
          </motion.article>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-28 px-4 py-16 sm:px-6">
        <h2 className="text-center font-display text-4xl font-extrabold text-white">Questions, answered</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className="glass-soft overflow-hidden rounded-3xl">
              <button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i} className="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white">{f.q}<ChevronDown className={`shrink-0 transition ${faq === i ? "rotate-180" : ""}`} size={18} /></button>
              <AnimatePresence>{faq === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-6 pb-5 text-sm leading-relaxed text-slate-300">{f.a}</motion.p>}</AnimatePresence>
            </div>
          ))}
        </div>
        <div className="glass mt-14 rounded-[28px] p-8 text-center">
          <LogoMark size={54} className="mx-auto" />
          <h2 className="mt-4 font-display text-3xl font-extrabold text-white">Ready to study smarter?</h2>
          <p className="mt-2 text-slate-300">Create your free CS account and pick your class and subjects.</p>
          <Link href="/signup" className="btn-primary mt-6">Get started — it’s free <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}
