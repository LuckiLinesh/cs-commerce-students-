"use client";
import { useState } from "react";
import { Check, Settings as Gear } from "lucide-react";
import { useStore } from "@/lib/store";
import { SUBJECTS } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";
export default function Settings() {
  const { user, profile, setProfile } = useStore();
  const [cls, setCls] = useState<ClassLevel>((profile.classLevel as ClassLevel) || "11");
  const [session, setSession] = useState(profile.session || "2026–27");
  const [goal, setGoal] = useState(profile.goal || "Board preparation");
  const [picked, setPicked] = useState<string[]>(profile.subjects);
  const [compact, setCompact] = useState(false); const [theme, setTheme] = useState("Midnight navy"); const [saved, setSaved] = useState(false);
  const available = SUBJECTS.filter(s => s.classes.includes(cls));
  const toggle = (slug: string) => setPicked(p => p.includes(slug) ? p.filter(x => x !== slug) : [...p, slug]);
  const save = () => { setProfile({ classLevel: cls, session, subjects: picked, goal }); try { localStorage.setItem("cs-prefs", JSON.stringify({ compact, theme })); } catch {} setSaved(true); setTimeout(() => setSaved(false), 2500); };
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><Gear size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Settings &amp; profile</h1>
      <div className="dash-panel mt-6 p-6" data-compact={compact}>
        <p className="text-sm text-[#a3a9b8]"><span className="font-medium text-[#eef0f5]">{user?.name}</span> · {user?.email} · {user?.role}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div><span className="dash-label" id="cls-label">Class</span>
            <div className="segmented" role="group" aria-labelledby="cls-label">
              <button type="button" aria-pressed={cls === "11"} onClick={() => { setCls("11"); setPicked([]); }}>Class 11</button>
              <button type="button" aria-pressed={cls === "12"} onClick={() => { setCls("12"); setPicked([]); }}>Class 12</button>
            </div>
          </div>
          <div><label className="dash-label" htmlFor="ses">Session</label><select id="ses" className="dash-input" value={session} onChange={e => setSession(e.target.value)}>{SESSIONS.map(s => <option key={s}>{s}</option>)}</select></div>
          <div><label className="dash-label" htmlFor="goal">Goal</label><select id="goal" className="dash-input" value={goal} onChange={e => setGoal(e.target.value)}>{["Board preparation", "Strong concepts", "Daily revision habit", "Score improvement"].map(s => <option key={s}>{s}</option>)}</select></div>
        </div>
        <h2 className="mt-8 text-sm font-medium text-[#eef0f5]">Subjects <span className="font-normal text-[#8b95a7] tabular-nums">· {picked.length} selected</span></h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {available.map(s => { const on = picked.includes(s.slug); return (
            <button key={s.slug} onClick={() => toggle(s.slug)} aria-pressed={on} className={`flex h-10 items-center justify-between rounded-lg border px-3.5 text-left text-sm transition-colors duration-150 ${on ? "border-white/[0.14] bg-[#2c2c2e] font-medium text-[#eef0f5]" : "border-white/[0.08] text-[#a3a9b8] hover:border-white/[0.14] hover:text-[#eef0f5]"}`}>
              <span>{s.name}{s.optional && <span className="ml-2 text-[10px] font-normal text-[#8b95a7]">Optional</span>}{s.code ? <span className="ml-2 text-xs text-[#8b95a7] tabular-nums">{s.code}</span> : null}</span>
              {on && <Check size={16} strokeWidth={1.5} className="text-[#39C6F4]" />}
            </button>); })}
        </div>
        <h2 className="mt-8 text-sm font-medium text-[#eef0f5]">Preferences</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="dash-raised flex h-11 cursor-pointer items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Theme
            <select aria-label="Theme" className="dash-input !w-auto !py-1.5 text-xs" value={theme} onChange={e => setTheme(e.target.value)}><option>Midnight navy</option><option>Arctic (coming soon)</option></select>
          </label>
          <label className="dash-raised flex h-11 cursor-pointer items-center justify-between rounded-lg px-3.5 text-sm text-[#eef0f5]">Compact cards
            <input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} className="h-4 w-4 accent-cyan-400" />
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#8b95a7]">Theme preference is saved with your profile. Midnight navy is the current theme; Arctic light ships with the content phase</p>
        <button onClick={save} className="dash-btn-primary mt-6">{saved ? "Saved" : "Save changes"}</button>
      </div>
    </div>
  );
}
