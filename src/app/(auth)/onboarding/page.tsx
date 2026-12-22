"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { subjectsForClass } from "@/lib/subjects";
import type { ClassLevel } from "@/lib/types";
import { SESSIONS } from "@/lib/types";

export default function Onboarding() {
  const { user, ready, profile, setProfile } = useStore(); const router = useRouter();
  const [cls, setCls] = useState<ClassLevel>("11"); const [session, setSession] = useState("2026-27"); const [goal, setGoal] = useState("Board preparation");
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => { if (ready && !user) router.replace("/signup"); }, [ready, user, router]);
  useEffect(() => { if (profile.classLevel) { setCls(profile.classLevel); setSession(profile.session); setPicked(profile.subjects); setGoal(profile.goal || goal); } // eslint-disable-next-line
  }, [ready]);
  const available = subjectsForClass(cls);
  useEffect(() => { if (picked.length === 0) setPicked(subjectsForClass(cls).map(s => s.slug)); }, [cls]); // eslint-disable-line
  const toggle = (slug: string) => setPicked(p => p.includes(slug) ? p.filter(x => x !== slug) : [...p, slug]);
  const chooseClass = (c: ClassLevel) => { setCls(c); setPicked(subjectsForClass(c).map(s => s.slug)); };
  if (!ready || !user) return <div className="mx-auto max-w-3xl px-4 py-16 text-base text-[var(--muted)]">Loading your profile.</div>;
  const finish = () => { setProfile({ classLevel: cls, session, subjects: picked, goal }); router.push("/dashboard"); };
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <div className="card p-6 sm:p-8">
        <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)] sm:text-[34px]">Set up your profile</h1>
        <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Hi {user.name.split(" ")[0]}. Choose your class, session and subjects. You can change these later in Settings.</p>
        <h2 className="label mt-8">Your class</h2>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Class">
          {(["11", "12"] as ClassLevel[]).map(c => (
            <button key={c} type="button" role="radio" aria-checked={cls === c} onClick={() => chooseClass(c)} className={`min-h-16 rounded-[16px] border p-4 text-left transition-colors duration-150 ${cls === c ? "border-[var(--fg)] bg-[var(--fill)]" : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]"}`}>
              <span className="font-display text-[22px] font-semibold text-[var(--fg)]">Class {c}</span>
              <span className="mt-1 block text-[15px] text-[var(--muted)]">{c === "11" ? "Foundation year" : "Board year"}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="session">Academic session</label><select id="session" className="input" value={session} onChange={e => setSession(e.target.value)}>{SESSIONS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div><label className="label" htmlFor="goal">Your goal</label><select id="goal" className="input" value={goal} onChange={e => setGoal(e.target.value)}>{["Board preparation", "Strong concepts", "Daily revision habit", "Score improvement"].map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <h2 className="label mt-8">Your subjects <span className="font-normal text-[var(--muted)]">({picked.length} selected)</span></h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {available.map(s => { const on = picked.includes(s.slug); return (
            <button key={s.slug} type="button" onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex min-h-12 items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left text-base font-medium transition-colors duration-150 ${on ? "border-[var(--fg)] bg-[var(--fill)] text-[var(--fg)]" : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--line-strong)]"}`}>
              <span>{s.name}</span>{on && <span aria-hidden className="text-[15px] text-[var(--muted)]">Selected</span>}
            </button>); })}
        </div>
        <button type="button" onClick={finish} disabled={picked.length === 0} className="btn-primary mt-8 w-full justify-center disabled:opacity-50">Save and open dashboard</button>
        {picked.length === 0 && <p role="alert" className="mt-3 text-center text-[15px] text-[var(--fg)]">Choose at least one subject to continue.</p>}
      </div>
    </section>
  );
}
