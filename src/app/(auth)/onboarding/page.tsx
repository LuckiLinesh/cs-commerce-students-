"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, GraduationCap } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import type { ClassLevel } from "@/lib/types";
import { SESSIONS } from "@/lib/types";
export default function Onboarding() {
  const { user, ready, profile, setProfile } = useStore(); const router = useRouter();
  const [cls, setCls] = useState<ClassLevel>("11"); const [session, setSession] = useState("2026–27"); const [goal, setGoal] = useState("Board preparation");
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => { if (ready && !user) router.replace("/signup"); }, [ready, user, router]);
  useEffect(() => { if (profile.classLevel) { setCls(profile.classLevel); setSession(profile.session); setPicked(profile.subjects); setGoal(profile.goal || goal); } // eslint-disable-next-line
  }, [ready]);
  const available = useMemo(() => SUBJECTS.filter(s => s.classes.includes(cls)), [cls]);
  useEffect(() => { if (picked.length === 0) setPicked(available.slice(0, 6).map(s => s.slug)); }, [cls]); // eslint-disable-line
  const toggle = (slug: string) => setPicked(p => p.includes(slug) ? p.filter(x => x !== slug) : [...p, slug]);
  if (!ready || !user) return <div className="grid min-h-[70vh] place-items-center pt-32 text-[var(--muted)]">Loading your profile…</div>;
  const finish = () => { setProfile({ classLevel: cls, session, subjects: picked, goal }); router.push("/dashboard"); };
  return (
    <section className="mx-auto max-w-3xl px-4 pb-24 pt-36">
      <div className="glass p-7 sm:p-9">
        <div className="flex items-center gap-4"><LogoMark size={48} /><div><h1 className="font-display text-[length:var(--type-title)] text-[var(--fg)]">Set up your CS profile</h1><p className="text-sm text-[var(--muted)]">Hi {user.name.split(" ")[0]} — tell CS what you’re studying. Change anytime in Settings.</p></div></div>
        <h2 className="label mt-8 flex items-center gap-2"><GraduationCap size={16} aria-hidden /> Your class</h2>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Class">
          {(["11","12"] as ClassLevel[]).map(c => <button key={c} role="radio" aria-checked={cls === c} onClick={() => { setCls(c); setPicked(SUBJECTS.filter(s => s.classes.includes(c)).slice(0, 6).map(s => s.slug)); }} className={`rounded-2xl border p-5 text-left transition-colors duration-150 ${cls === c ? "border-[var(--fg)] bg-[var(--fill)]" : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]"}`}><span className="font-display text-[length:var(--type-title)] text-[var(--fg)]">Class {c}</span><span className="mt-1 block text-xs text-[var(--muted)]">{c === "11" ? "Foundation year" : "Board year"}</span></button>)}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="session">Academic session</label><select id="session" className="input" value={session} onChange={e => setSession(e.target.value)}>{SESSIONS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div><label className="label" htmlFor="goal">Your goal</label><select id="goal" className="input" value={goal} onChange={e => setGoal(e.target.value)}>{["Board preparation","Strong concepts","Daily revision habit","Score improvement"].map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <h2 className="label mt-8">Your subjects <span className="font-normal text-[var(--muted)]">({picked.length} selected — schools differ, so pick yours)</span></h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {available.map(s => { const on = picked.includes(s.slug); return (
            <button key={s.slug} onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors duration-150 ${on ? "border-[var(--fg)] bg-[var(--fill)] text-[var(--fg)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg-2)] hover:border-[var(--line-strong)]"}`}>
              <span>{s.name}{s.optional && <span className="ml-2 text-[11px] font-normal text-[var(--muted)]">Optional</span>}{s.code ? <span className="ml-2 rounded-full bg-[var(--fill)] px-1.5 py-0.5 text-[11px] font-normal text-[var(--muted)]">{s.code}</span> : null}</span>{on && <Check size={16} aria-hidden className="text-[var(--fg)]" />}
            </button>); })}
        </div>
        <button onClick={finish} disabled={picked.length === 0} className="btn-primary mt-8 w-full justify-center disabled:opacity-50">Save &amp; open my dashboard</button>
        {picked.length === 0 && <p className="mt-3 text-center text-xs text-[var(--danger)]">Choose at least one subject to continue.</p>}
      </div>
    </section>
  );
}
