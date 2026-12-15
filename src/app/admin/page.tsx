"use client";
import { useEffect, useState } from "react";
import { BookOpen, Database, FileUp, GraduationCap, Layers, ShieldCheck, Users } from "lucide-react";
import { SUBJECTS } from "@/lib/subjects";
import { SESSIONS } from "@/lib/types";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
const COLLECTIONS = ["Notes","Questions (MCQ)","Short answers","Long answers","Case studies","Previous-year questions","Solutions","Practice tests","Definitions","Formula sheets"];
export default function Admin() {
  const { user } = useStore();
  const [pub, setPub] = useState<Record<string, boolean>>({});
  const [importMsg, setImportMsg] = useState("");
  const [studentCount, setStudentCount] = useState<number | null>(null);
  useEffect(() => { supabase?.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student").then(({ count }) => setStudentCount(count ?? 0)); }, []);
  const toggle = (slug: string) => setPub(p => ({ ...p, [slug]: !p[slug] }));
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-4xl font-extrabold text-white">Admin panel</h1><p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">Content-management foundation for CS. Everything starts <span className="font-bold text-white">empty</span> — add chapters, notes and questions here later, keep them in <b>Draft</b>, then <b>Publish</b>. Students only ever see published content.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { i: Users, k: "Registered students", v: studentCount === null ? "…" : String(studentCount), s: `${user?.email ?? "—"} (you)` },
          { i: BookOpen, k: "Subjects configured", v: `${SUBJECTS.length}`, s: "Class 11 & 12" },
          { i: Layers, k: "Chapters published", v: "0", s: "Intentionally empty in v1" },
          { i: Database, k: "Content items", v: "0", s: "No notes / MCQs / PYQs yet" },
        ].map(c => <div key={c.k} className="glass rounded-3xl p-5"><c.i className="text-cyan-300" size={22} /><p className="mt-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">{c.k}</p><p className="mt-1 font-display text-2xl font-extrabold text-white">{c.v}</p><p className="text-xs text-slate-400">{c.s}</p></div>)}
      </div>

      <section className="glass rounded-[28px] p-6" aria-label="Subjects and sessions">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white"><GraduationCap className="text-cyan-300" /> Classes, sessions & subjects</h2>
        <p className="mt-1 text-sm text-slate-300">Sessions: {SESSIONS.join(" · ")}. Toggle a subject to <b>Published</b> to list it for students; keep future subjects in Draft. This is the same config that powers onboarding and the library.</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400"><th className="py-3 pr-4">Subject</th><th className="py-3 pr-4">Category</th><th className="py-3 pr-4">Classes</th><th className="py-3 pr-4">Chapters</th><th className="py-3">Status</th></tr></thead>
          <tbody>{SUBJECTS.map(s => <tr key={s.slug} className="border-b border-white/5"><td className="py-3 pr-4 font-semibold text-white">{s.name}{s.code ? <span className="ml-2 text-xs text-cyan-200">{s.code}</span> : null}</td><td className="py-3 pr-4 capitalize text-slate-300">{s.category}</td><td className="py-3 pr-4 text-slate-300">{s.classes.join(", ")}</td><td className="py-3 pr-4 text-slate-400">0</td><td className="py-3"><button onClick={() => toggle(s.slug)} aria-pressed={!!pub[s.slug]} className={`rounded-full px-3 py-1.5 text-xs font-bold ${pub[s.slug] ? "bg-emerald-400/20 text-emerald-100" : "bg-white/10 text-slate-200"}`}>{pub[s.slug] ? "● Published" : "○ Draft"}</button></td></tr>)}</tbody>
        </table></div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-soft rounded-[28px] p-6" aria-label="Content collections">
          <h2 className="font-display text-xl font-bold text-white">Content collections</h2>
          <p className="mt-1 text-sm text-slate-300">Empty tables ready for the content phase. Each item will carry: class, subject, chapter, session, draft/published, author and timestamps.</p>
          <ul className="mt-4 space-y-2">{COLLECTIONS.map(c => <li key={c} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-2.5 text-sm"><span className="font-semibold text-white">{c}</span><span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-300">0 items · Draft system on</span></li>)}</ul>
        </section>
        <section className="glass-soft rounded-[28px] p-6" aria-label="Import and roles">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white"><FileUp className="text-cyan-300" /> Bulk import (foundation)</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">Import will accept structured files (CSV/JSON) mapping to subject → chapter → content type. The importer is intentionally inert in v1 — no sample educational data is shipped.</p>
          <input type="file" disabled className="mt-4 block w-full cursor-not-allowed rounded-2xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-4 text-sm text-slate-400" aria-label="Bulk import file (disabled in v1)" />
          <button onClick={() => setImportMsg("Import activates with the content phase — schema is in supabase/schema.sql.")} className="btn-ghost mt-3 text-sm">Check import readiness</button>
          {importMsg && <p className="mt-3 text-sm text-cyan-100">{importMsg}</p>}
          <h3 className="mt-6 flex items-center gap-2 font-display font-bold text-white"><ShieldCheck className="text-cyan-300" size={18} /> Roles & security</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-300"><li>• <b className="text-white">student</b> — own profile, bookmarks, notes, planner; published content only.</li><li>• <b className="text-white">admin</b> — subjects, sessions, chapters, content CRUD, publishing, user roles.</li><li>• Enforced in Postgres RLS (see <code className="text-cyan-200">supabase/schema.sql</code>), not just UI hiding.</li></ul>
        </section>
      </div>
      <p className="text-center text-xs text-slate-400">Student profiles, enrolments, notes, plans and bookmarks are live in Postgres via RLS. Subject publish toggles above are interface state in this release and will write to <code>subjects.status</code> when subject management moves into this panel.</p>
    </div>
  );
}
