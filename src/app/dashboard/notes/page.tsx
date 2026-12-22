"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";

export default function Notes() {
  const { notes, addNote, deleteNote } = useStore();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setErr("Add a note title"); return; }
    addNote(title.trim(), body.trim());
    setTitle("");
    setBody("");
    setErr(null);
  };
  return (
    <div>
      <h1 className="font-semibold leading-tight text-[length:var(--type-title)] text-[var(--fg)]">My notes</h1>
      <p className="mt-2 max-w-2xl text-base leading-[1.6] text-[var(--muted)]">Your own notes, separate from CS chapter content and saved to your account.</p>
      <form className="dash-panel mt-6 space-y-4 p-6" onSubmit={submit} noValidate>
        <div>
          <label className="dash-label" htmlFor="nt">Note title</label>
          <input
            id="nt"
            className="dash-input"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (err) setErr(null); }}
            placeholder="Doubts to ask in class"
            aria-invalid={Boolean(err)}
            aria-describedby={err ? "nt-err" : undefined}
          />
          {err && <p id="nt-err" role="alert" className="mt-1.5 text-[15px] text-[var(--fg)]">{err}</p>}
        </div>
        <div>
          <label className="dash-label" htmlFor="nb">Note</label>
          <textarea id="nb" className="dash-input min-h-24" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write in your own words" />
        </div>
        <button className="dash-btn-primary" type="submit">Save note</button>
      </form>
      <div className="mt-6">
        {notes.length === 0 ? (
          <EmptyState title="No personal notes yet" body="Write down doubts and reminders here as you study. Your notes stay separate from chapter content." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {notes.map((n) => (
              <article key={n.id} className="dash-panel p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words text-base font-semibold text-[var(--fg)]">{n.title}</h2>
                  <button onClick={() => deleteNote(n.id)} aria-label="Delete note" className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-[12px] text-[var(--muted)] hover:bg-[var(--fill)] hover:text-[var(--fg)]">
                    <Trash2 size={18} strokeWidth={1.6} aria-hidden />
                  </button>
                </div>
                {n.body && <p className="mt-2 whitespace-pre-wrap text-base leading-[1.6] text-[var(--muted)]">{n.body}</p>}
                <p className="mt-3 text-[15px] text-[var(--muted)] tabular-nums">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
