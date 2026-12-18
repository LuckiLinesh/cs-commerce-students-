"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Settings as Gear } from "lucide-react";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
import ThemeToggle from "@/components/ThemeToggle";
export default function Settings() {
  const { user, profile, setProfile, ready } = useStore();
  const [cls, setCls] = useState<ClassLevel>((profile.classLevel as ClassLevel) || "11");
  const [session, setSession] = useState(profile.session || "2026–27");
  const [goal, setGoal] = useState(profile.goal || "Board preparation");
  const [picksByClass, setPicksByClass] = useState<Record<ClassLevel, string[]>>({
    "11": profile.subjectsByClass?.["11"] || [],
    "12": profile.subjectsByClass?.["12"] || [],
  });
  const [compact, setCompact] = useState(Boolean(profile.compact));
  const [saved, setSaved] = useState(false);
  const inited = useRef(false);
  useEffect(() => {
    if (!ready || inited.current) return;
    inited.current = true;
    setCls((profile.classLevel as ClassLevel) || "11");
    setSession(profile.session || "2026–27");
    setGoal(profile.goal || "Board preparation");
    setPicksByClass({ "11": profile.subjectsByClass?.["11"] || [], "12": profile.subjectsByClass?.["12"] || [] });
    setCompact(Boolean(profile.compact));
  }, [ready, profile]);
  const picked = picksByClass[cls] || [];
  const available = SUBJECTS.filter(s => s.classes.includes(cls));
  const toggle = (slug: string) => setPicksByClass(prev => ({ ...prev, [cls]: (prev[cls] || []).includes(slug) ? (prev[cls] || []).filter(x => x !== slug) : [...(prev[cls] || []), slug] }));
  const save = () => {
    setProfile({ classLevel: cls, session, subjects: picked, goal, subjectsByClass: picksByClass, compact });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[length:var(--type-title)] text-[#eef0f5]"><Gear size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Settings &amp; profile</h1>
      <div className="dash-panel mt-6 p-6" data-compact={compact}>
        <p className="text-sm text-[#a3a9b8]"><span className="font-medium text-[#eef0f5]">{user?.name}</span> · {user?.email} · {user?.role}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div><span className="dash-label" id="cls-label">Class</span>
            <div className="segmented" role="group" aria-labelledby="cls-label">
              <button type="button" aria-pressed={cls === "11"} onClick={() => setCls("11")}>Class 11</button>
              <button type="button" aria-pressed={cls === "12"} onClick={() => setCls("12")}>Class 12</button>
            </div>
          </div>
          <div><label className="dash-label" htmlFor="ses">Session</label><select id="ses" className="dash-input" value={session} onChange={e => setSession(e.target.value)}>{SESSIONS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div><label className="dash-label" htmlFor="goal">Goal</label><select id="goal" className="dash-input" value={goal} onChange={e => setGoal(e.target.value)}>{["Board preparation", "Strong concepts", "Daily revision habit", "Score improvement"].map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <h2 className="mt-8 text-sm font-medium text-[#eef0f5]">Subjects <span className="font-normal text-[#8b95a7] tabular-nums">· {picked.length} selected for Class {cls}</span></h2>
        <p className="mt-1 text-xs text-[#8b95a7]">Class 11 and Class 12 picks are saved separately, so switching class never clears your selections.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {available.map(s => { const on = picked.includes(s.slug); return (
            <button key={s.slug} onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex h-10 items-center justify-between rounded-lg border px-3.5 text-left text-sm transition-colors duration-150 ${on ? "border-[var(--line-strong)] bg-[var(--fill-strong)] font-medium text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"}`}>
              <span>{s.name}{s.code ? <span className="ml-2 text-xs text-[var(--muted)] tabular-nums">{s.code}</span> : null}</span>
              {on && <Check size={16} strokeWidth={1.5} className="text-[var(--fg)]" />}
            </button>); })}
        </div>
        <h2 className="mt-8 text-sm font-medium text-[#eef0f5]">Preferences</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="dash-raised flex flex-wrap items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm text-[#eef0f5] sm:col-span-2">
            <span>Appearance</span>
            <ThemeToggle />
          </div>
          <label className="dash-raised flex h-11 cursor-pointer items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Compact cards
            <input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} className="h-4 w-4 accent-[var(--fg)]" />
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#8b95a7]">Preferences are saved to your profile and restored on every device. Appearance follows your device unless you pick Light or Dark.</p>
        <button onClick={save} className="dash-btn-primary mt-6">{saved ? "Saved" : "Save changes"}</button>
      </div>
    </div>
  );
}
