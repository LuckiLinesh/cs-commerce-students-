"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";

export default function Planner() {
  const { plan, addPlan, deletePlan } = useStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<"study" | "revision" | "test">("study");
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
    setTitle("");
    setDate("");
  };
  return (
    <div>
      <h1 className="font-semibold leading-tight text-[length:var(--type-title)] text-[var(--fg)]">Study planner</h1>
      <p className="mt-2 max-w-2xl text-base leading-[1.6] text-[var(--muted)]">Plan study, revision and test sessions in date order. Saved to your account and synced across your devices.</p>
      <form className="dash-panel mt-6 grid gap-4 p-6 sm:grid-cols-[1.4fr_1fr_1fr_auto]" onSubmit={submit} noValidate>
        <div>
          <label className="dash-label" htmlFor="t">Session</label>
          <input
            id="t"
            className="dash-input"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (errors.title) setErrors((p) => ({ ...p, title: undefined })); }}
            placeholder="Accountancy - journal practice"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "t-err" : undefined}
          />
          {errors.title && <p id="t-err" role="alert" className="mt-1.5 text-[15px] text-[var(--fg)]">{errors.title}</p>}
        </div>
        <div>
          <label className="dash-label" htmlFor="d">Date</label>
          <input
            id="d"
            className="dash-input"
            type="date"
            min={today}
            value={date}
            onChange={(e) => { setDate(e.target.value); if (errors.date) setErrors((p) => ({ ...p, date: undefined })); }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? "d-err" : undefined}
          />
          {errors.date && <p id="d-err" role="alert" className="mt-1.5 text-[15px] text-[var(--fg)]">{errors.date}</p>}
        </div>
        <div>
          <label className="dash-label" htmlFor="k">Type</label>
          <select id="k" className="dash-input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="study">Study</option>
            <option value="revision">Revision</option>
            <option value="test">Test</option>
          </select>
        </div>
        <button className="dash-btn-primary self-end" type="submit">Add session</button>
      </form>
      <div className="mt-6">
        {sorted.length === 0 ? (
          <EmptyState title="Your calendar is empty" body="Add a study or revision session above and it will appear here in date order." />
        ) : (
          <ul className="space-y-2">
            {sorted.map((p) => (
              <li key={p.id} className="dash-panel flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="break-words text-base font-medium text-[var(--fg)]">{p.title}</p>
                  <p className="text-[15px] capitalize text-[var(--muted)]">{p.kind}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[15px] text-[var(--muted)] tabular-nums">{new Date(p.date + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
                  <button onClick={() => deletePlan(p.id)} aria-label={`Delete ${p.title}`} className="grid min-h-11 min-w-11 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]">
                    <Trash2 size={18} strokeWidth={1.6} aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
