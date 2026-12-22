"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { subjectsForClass } from "@/lib/subjects";
import { SESSIONS, type ClassLevel } from "@/lib/types";

export default function Settings() {
  const { user, profile, setProfile, ready } = useStore();
  const [cls, setCls] = useState<ClassLevel>((profile.classLevel as ClassLevel) || "11");
  const [session, setSession] = useState(profile.session || "2026-27");
  const [goal, setGoal] = useState(profile.goal || "Board preparation");
  const [picksByClass, setPicksByClass] = useState<Record<ClassLevel, string[]>>({
    "11": profile.subjectsByClass?.["11"] || [],
    "12": profile.subjectsByClass?.["12"] || [],
  });
  const [compact, setCompact] = useState(Boolean(profile.compact));
  const [saved, setSaved] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryErr, setRecoveryErr] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const inited = useRef(false);
  useEffect(() => {
    if (!ready || inited.current) return;
    inited.current = true;
    setCls((profile.classLevel as ClassLevel) || "11");
    setSession(profile.session || "2026-27");
    setGoal(profile.goal || "Board preparation");
    setPicksByClass({ "11": profile.subjectsByClass?.["11"] || [], "12": profile.subjectsByClass?.["12"] || [] });
    setCompact(Boolean(profile.compact));
  }, [ready, profile]);
  const picked = picksByClass[cls] || [];
  const available = subjectsForClass(cls);
  const toggle = (slug: string) =>
    setPicksByClass((prev) => ({
      ...prev,
      [cls]: (prev[cls] || []).includes(slug) ? (prev[cls] || []).filter((x) => x !== slug) : [...(prev[cls] || []), slug],
    }));
  const save = () => {
    setProfile({ classLevel: cls, session, subjects: picked, goal, subjectsByClass: picksByClass, compact });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };
  const createRecoveryCode = async () => {
    setRecoveryErr("");
    setRecoveryBusy(true);
    try {
      const res = await fetch("/api/auth/recovery", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string; recoveryCode?: string };
      if (!res.ok || !data.recoveryCode) {
        setRecoveryErr(data.error || "Could not create a recovery code. Try again.");
        return;
      }
      setRecoveryCode(data.recoveryCode);
    } catch {
      setRecoveryErr("Could not reach the server. Check your connection and try again.");
    } finally {
      setRecoveryBusy(false);
    }
  };
  return (
    <div>
      <h1 className="font-semibold leading-tight text-[length:var(--type-title)] text-[var(--fg)]">Settings and profile</h1>
      <div className="card mt-6 p-6" data-compact={compact}>
        <p className="text-base leading-[1.6] text-[var(--muted)]"><span className="font-medium text-[var(--fg)]">{user?.name}</span> - {user?.email}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <span className="dash-label" id="cls-label">Class</span>
            <div className="segmented" role="group" aria-labelledby="cls-label">
              <button type="button" aria-pressed={cls === "11"} onClick={() => setCls("11")}>Class 11</button>
              <button type="button" aria-pressed={cls === "12"} onClick={() => setCls("12")}>Class 12</button>
            </div>
          </div>
          <div>
            <label className="dash-label" htmlFor="ses">Session</label>
            <select id="ses" className="dash-input" value={session} onChange={(e) => setSession(e.target.value)}>
              {SESSIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="dash-label" htmlFor="goal">Goal</label>
            <select id="goal" className="dash-input" value={goal} onChange={(e) => setGoal(e.target.value)}>
              {["Board preparation", "Strong concepts", "Daily revision habit", "Score improvement"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <h2 className="mt-8 text-[22px] font-semibold text-[var(--fg)]">Subjects <span className="text-base font-normal text-[var(--muted)] tabular-nums">- {picked.length} selected for Class {cls}</span></h2>
        <p className="mt-1 text-base leading-[1.6] text-[var(--muted)]">Class 11 and Class 12 picks are saved separately, so switching class never clears your selections.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {available.map((s) => {
            const on = picked.includes(s.slug);
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => toggle(s.slug)}
                aria-pressed={on}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-[12px] border px-3.5 text-left text-base transition-colors duration-150 ${on ? "border-[var(--fg)] bg-[var(--fill)] font-medium text-[var(--fg)]" : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"}`}
              >
                <span>{s.name}</span>
                {on && <span aria-hidden className="shrink-0 text-[15px] text-[var(--muted)]">Selected</span>}
              </button>
            );
          })}
        </div>
        <h2 className="mt-8 text-[22px] font-semibold text-[var(--fg)]">Preferences</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="dash-raised flex min-h-12 cursor-pointer items-center justify-between rounded-[12px] px-3.5 text-base text-[var(--fg)]">
            Compact cards
            <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} className="h-4 w-4 accent-[var(--fg)]" />
          </label>
        </div>
        <p className="mt-3 text-base leading-[1.6] text-[var(--muted)]">Preferences are saved to your profile and restored on every device.</p>
        <button type="button" onClick={save} className="dash-btn-primary mt-6 min-h-12">{saved ? "Saved" : "Save changes"}</button>
      </div>

      <div className="card mt-6 p-6">
        <h2 className="text-[22px] font-semibold text-[var(--fg)]">Recovery code</h2>
        <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">A recovery code resets your password without email. Creating a new code replaces the old one and is shown only once.</p>
        {recoveryErr && <p role="alert" className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">{recoveryErr}</p>}
        {recoveryCode && (
          <>
            <p className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-4 text-center font-mono text-[24px] font-semibold tracking-[0.08em] text-[var(--fg)]" data-testid="recovery-code">{recoveryCode}</p>
            <p className="mt-3 text-base leading-[1.6] text-[var(--muted)]">Save this code somewhere safe. It is shown only once.</p>
          </>
        )}
        <button type="button" onClick={createRecoveryCode} disabled={recoveryBusy} className="dash-btn-secondary mt-4 min-h-12">
          {recoveryBusy ? "Creating code." : recoveryCode ? "Create another recovery code" : "Create a recovery code"}
        </button>
      </div>
    </div>
  );
}
