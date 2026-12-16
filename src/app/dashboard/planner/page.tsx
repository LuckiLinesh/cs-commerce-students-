"use client";
import { useState } from "react";
import { CalendarDays, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
export default function Planner() {
  const { plan, addPlan, deletePlan } = useStore();
  const [title, setTitle] = useState(""); const [date, setDate] = useState(""); const [kind, setKind] = useState<"study"|"revision"|"test">("study");
  const [errors, setErrors] = useState<{ title?: string; date?: string }>({});
  const today = new Date().toLocaleDateString("en-CA");
  const sorted = [...plan].sort((a, b) => a.date.localeCompare(b.date));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: { title?: string; date?: string } = {};
    if (!title.trim()) next.title = "Add a session name";
    if (!date) next.date = "Pick a date";
    else if (date < today) next.date = "Pick today or a future date";
    setErrors(next);
    if (next.title || next.date) return;
    addPlan(title.trim(), date, kind);
    setTitle(""); setDate("");
  };
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><CalendarDays size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> Study planner</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a3a9b8]">Plan study, revision and test sessions in date order. Saved to your account and synced across your devices</p>
      <form className="dash-panel mt-6 grid gap-4 p-6 sm:grid-cols-[1.4fr_1fr_1fr_auto]" onSubmit={submit} noValidate>
        <div>
          <label className="dash-label" htmlFor="t">Session</label>
          <input id="t" className="dash-input" value={title} onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: undefined })); }} placeholder="Accountancy — journal practice" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "t-err" : undefined} />
          {errors.title && <p id="t-err" role="alert" className="mt-1.5 text-xs text-rose-300">{errors.title}</p>}
        </div>
        <div>
          <label className="dash-label" htmlFor="d">Date</label>
          <input id="d" className="dash-input [color-scheme:dark]" type="date" min={today} value={date} onChange={e => { setDate(e.target.value); if (errors.date) setErrors(p => ({ ...p, date: undefined })); }} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? "d-err" : undefined} />
          {errors.date && <p id="d-err" role="alert" className="mt-1.5 text-xs text-rose-300">{errors.date}</p>}
        </div>
        <div><label className="dash-label" htmlFor="k">Type</label><select id="k" className="dash-input" value={kind} onChange={e => setKind(e.target.value as typeof kind)}><option value="study">Study</option><option value="revision">Revision</option><option value="test">Test</option></select></div>
        <button className="dash-btn-primary self-end" type="submit">Add session</button>
      </form>
      <div className="mt-6">
        {sorted.length === 0 ? <EmptyState title="Your calendar is empty" body="Add a study or revision session above and it will appear here in date order — your personal revision calendar" />
          : <ul className="space-y-2">{sorted.map(p => (
            <li key={p.id} className="dash-panel flex h-14 items-center justify-between gap-4 px-5">
              <div className="min-w-0"><p className="truncate text-sm font-medium text-[#eef0f5]">{p.title}</p><p className="text-xs capitalize text-[#8b95a7]">{p.kind}</p></div>
              <div className="flex shrink-0 items-center gap-3"><span className="text-sm text-[#a3a9b8] tabular-nums">{new Date(p.date + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
              <button onClick={() => deletePlan(p.id)} aria-label={`Delete ${p.title}`} className="grid min-h-11 min-w-11 place-items-center rounded-md lg:min-h-9 lg:min-w-9 text-[#8b95a7] transition-colors duration-150 hover:text-[#eef0f5]"><Trash2 size={16} strokeWidth={1.5} /></button></div>
            </li>))}</ul>}
      </div>
    </div>
  );
}
