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
      <div><h1 className="font-display text-[length:var(--type-title)] text-[var(--fg)]">Admin panel</h1><p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">Content-management foundation for CS. Everything starts <span className="font-semibold text-[var(--fg)]">empty</span> — add chapters, notes and questions here later, keep them in <b>Draft</b>, then <b>Publish</b>. Students only ever see published content.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { i: Users, k: "Registered students", v: studentCount === null ? "…" : String(studentCount), s: `${user?.email ?? "—"} (you)` },
          { i: BookOpen, k: "Subjects configured", v: `${SUBJECTS.length}`, s: "Class 11 & 12" },
          { i: Layers, k: "Chapters published", v: "0", s: "Intentionally empty in v1" },
          { i: Database, k: "Content items", v: "0", s: "No notes / MCQs / PYQs yet" },
        ].map(c => <div key={c.k} className="glass p-5"><c.i className="text-[var(--muted)]" size={22} aria-hidden /><p className="mt-3 text-[13px] font-medium text-[var(--muted)]">{c.k}</p><p className="mt-1 font-display text-[length:var(--type-title)] text-[var(--fg)]">{c.v}</p><p className="text-xs text-[var(--muted)]">{c.s}</p></div>)}
      </div>

      <section className="glass p-6" aria-label="Subjects and sessions">
        <h2 className="flex items-center gap-2 font-display text-[length:var(--type-body)] font-semibold text-[var(--fg)]"><GraduationCap className="text-[var(--muted)]" aria-hidden /> Classes, sessions &amp; subjects</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Sessions: {SESSIONS.join(" · ")}. Toggle a subject to <b>Published</b> to list it for students; keep future subjects in Draft. This is the same config that powers onboarding and the library.</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]"><th className="py-3 pr-4">Subject</th><th className="py-3 pr-4">Category</th><th className="py-3 pr-4">Classes</th><th className="py-3 pr-4">Chapters</th><th className="py-3">Status</th></tr></thead>
          <tbody>{SUBJECTS.map(s => <tr key={s.slug} className="border-b border-[var(--line)]"><td className="py-3 pr-4 font-semibold text-[var(--fg)]">{s.name}{s.code ? <span className="ml-2 text-xs font-normal text-[var(--muted)]">{s.code}</span> : null}</td><td className="py-3 pr-4 capitalize text-[var(--muted)]">{s.category}</td><td className="py-3 pr-4 text-[var(--muted)]">{s.classes.join(", ")}</td><td className="py-3 pr-4 text-[var(--muted)]">0</td><td className="py-3"><button onClick={() => toggle(s.slug)} aria-pressed={!!pub[s.slug]} className={`rounded-full border border-[var(--line)] bg-[var(--fill)] px-3 py-1.5 text-xs font-medium ${pub[s.slug] ? "text-[var(--success)]" : "text-[var(--muted)]"}`}>{pub[s.slug] ? "● Published" : "○ Draft"}</button></td></tr>)}</tbody>
        </table></div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-soft p-6" aria-label="Content collections">
          <h2 className="font-display text-[length:var(--type-body)] font-semibold text-[var(--fg)]">Content collections</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Empty tables ready for the content phase. Each item will carry: class, subject, chapter, session, draft/published, author and timestamps.</p>
          <ul className="mt-4 space-y-2">{COLLECTIONS.map(c => <li key={c} className="flex items-center justify-between rounded-2xl bg-[var(--fill)] px-4 py-2.5 text-sm"><span className="font-medium text-[var(--fg)]">{c}</span><span className="rounded-full bg-[var(--fill-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--muted)]">0 items · Draft system on</span></li>)}</ul>
        </section>
        <section className="glass-soft p-6" aria-label="Import and roles">
          <h2 className="flex items-center gap-2 font-display text-[length:var(--type-body)] font-semibold text-[var(--fg)]"><FileUp className="text-[var(--muted)]" aria-hidden /> Bulk import (foundation)</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Import will accept structured files (CSV/JSON) mapping to subject → chapter → content type. The importer is intentionally inert in v1 — no sample educational data is shipped.</p>
          <input type="file" disabled className="mt-4 block w-full cursor-not-allowed rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--fill)] px-4 py-4 text-sm text-[var(--muted)]" aria-label="Bulk import file (disabled in v1)" />
          <button onClick={() => setImportMsg("Import activates with the content phase — schema is in supabase/schema.sql.")} className="btn-ghost mt-3 text-sm">Check import readiness</button>
          {importMsg && <p className="mt-3 text-sm text-[var(--fg)]">{importMsg}</p>}
          <h3 className="mt-6 flex items-center gap-2 font-display font-semibold text-[var(--fg)]"><ShieldCheck className="text-[var(--muted)]" size={18} aria-hidden /> Roles &amp; security</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--muted)]"><li>• <b className="text-[var(--fg)]">student</b> — own profile, bookmarks, notes, planner; published content only.</li><li>• <b className="text-[var(--fg)]">admin</b> — subjects, sessions, chapters, content CRUD, publishing, user roles.</li><li>• Enforced in Postgres RLS (see <code className="text-[var(--fg)]">supabase/schema.sql</code>), not just UI hiding.</li></ul>
        </section>
      </div>
      <p className="text-center text-xs text-[var(--muted)]">Student profiles, enrolments, notes, plans and bookmarks are live in Postgres via RLS. Subject publish toggles above are interface state in this release and will write to <code>subjects.status</code> when subject management moves into this panel.</p>
    </div>
  );
}
