"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Settings as Gear } from "lucide-react";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
import ThemeToggle from "@/components/ThemeToggle";
import { applyTheme, normaliseTheme, THEME_KEY, type ThemeMode } from "@/lib/theme";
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
  const [theme, setTheme] = useState<ThemeMode>(normaliseTheme(profile.theme));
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
    setTheme(normaliseTheme(profile.theme));
  }, [ready, profile]);
  const picked = picksByClass[cls] || [];
  const available = SUBJECTS.filter(s => s.classes.includes(cls));
  const toggle = (slug: string) => setPicksByClass(prev => ({ ...prev, [cls]: (prev[cls] || []).includes(slug) ? (prev[cls] || []).filter(x => x !== slug) : [...(prev[cls] || []), slug] }));
  const save = () => {
    setProfile({ classLevel: cls, session, subjects: picked, goal, subjectsByClass: picksByClass, compact, theme });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><Gear size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Settings &amp; profile</h1>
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
            <button key={s.slug} onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex h-10 items-center justify-between rounded-lg border px-3.5 text-left text-sm transition-colors duration-150 ${on ? "border-white/[0.14] bg-[#2c2c2e] font-medium text-[#eef0f5]" : "border-white/[0.08] text-[#a3a9b8] hover:border-white/[0.14] hover:text-[#eef0f5]"}`}>
              <span>{s.name}{s.code ? <span className="ml-2 text-xs text-[#8b95a7] tabular-nums">{s.code}</span> : null}</span>
              {on && <Check size={16} strokeWidth={1.5} className="text-[#39C6F4]" />}
            </button>); })}
        </div>
        <h2 className="mt-8 text-sm font-medium text-[#eef0f5]">Preferences</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="dash-raised flex h-11 items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Quick appearance <ThemeToggle compact /></div>
          <label className="dash-raised flex h-11 cursor-pointer items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Theme
            <select aria-label="Theme" className="dash-input !w-auto !py-1.5 text-xs" value={theme} onChange={e => { const mode = e.target.value as ThemeMode; setTheme(mode); applyTheme(mode); try { window.localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ } }}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select>
          </label>
          <label className="dash-raised flex h-11 cursor-pointer items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Compact cards
            <input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#8b95a7]">Preferences are saved to your profile and restored on every device. Appearance follows your device unless you pick Light or Dark.</p>
        <button onClick={save} className="dash-btn-primary mt-6">{saved ? "Saved" : "Save changes"}</button>
      </div>
    </div>
  );
}
