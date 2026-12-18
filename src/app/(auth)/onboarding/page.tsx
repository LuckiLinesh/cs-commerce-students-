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
  if (!ready || !user) return <div className="grid min-h-[70vh] place-items-center pt-32 text-slate-300">Loading your profile…</div>;
  const finish = () => { setProfile({ classLevel: cls, session, subjects: picked, goal }); router.push("/dashboard"); };
  return (
    <section className="mx-auto max-w-3xl px-4 pb-24 pt-36">
      <div className="glass p-7 sm:p-9">
        <div className="flex items-center gap-4"><LogoMark size={48} /><div><h1 className="font-display text-[length:var(--type-title)] text-white">Set up your CS profile</h1><p className="text-sm text-slate-300">Hi {user.name.split(" ")[0]} — tell CS what you’re studying. Change anytime in Settings.</p></div></div>
        <h2 className="label mt-8 flex items-center gap-2"><GraduationCap size={16} /> Your class</h2>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Class">
          {(["11","12"] as ClassLevel[]).map(c => <button key={c} role="radio" aria-checked={cls === c} onClick={() => { setCls(c); setPicked(SUBJECTS.filter(s => s.classes.includes(c)).slice(0, 6).map(s => s.slug)); }} className={`rounded-2xl border p-5 text-left transition ${cls === c ? "border-cyan-300 bg-cyan-400/15" : "border-white/12 bg-white/[0.03] hover:border-cyan-200/40"}`}><span className="font-display text-[length:var(--type-title)] text-white">Class {c}</span><span className="mt-1 block text-xs text-slate-300">{c === "11" ? "Foundation year" : "Board year"}</span></button>)}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="session">Academic session</label><select id="session" className="input" value={session} onChange={e => setSession(e.target.value)}>{SESSIONS.map(s => <option key={s} className="bg-navy-900">{s}</option>)}</select></div>
          <div><label className="label" htmlFor="goal">Your goal</label><select id="goal" className="input" value={goal} onChange={e => setGoal(e.target.value)}>{["Board preparation","Strong concepts","Daily revision habit","Score improvement"].map(s => <option key={s} className="bg-navy-900">{s}</option>)}</select></div>
        </div>
        <h2 className="label mt-8">Your subjects <span className="font-normal text-slate-400">({picked.length} selected — schools differ, so pick yours)</span></h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {available.map(s => { const on = picked.includes(s.slug); return (
            <button key={s.slug} onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${on ? "border-cyan-300/70 bg-cyan-400/12 text-white" : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-cyan-200/40"}`}>
              <span>{s.name}{s.optional && <span className="ml-2 text-[10px] font-normal text-[#8b95a7]">Optional</span>}{s.code ? <span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{s.code}</span> : null}</span>{on && <Check size={16} className="text-cyan-300" />}
            </button>); })}
        </div>
        <button onClick={finish} disabled={picked.length === 0} className="btn-primary mt-8 w-full justify-center disabled:opacity-50">Save & open my dashboard</button>
        {picked.length === 0 && <p className="mt-3 text-center text-xs text-rose-200">Choose at least one subject to continue.</p>}
      </div>
    </section>
  );
}
