"use client";
import { useState } from "react";
import { NotebookPen, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState } from "@/components/ui";
export default function Notes() {
  const { notes, addNote, deleteNote } = useStore();
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setErr("Add a note title"); return; }
    addNote(title.trim(), body.trim()); setTitle(""); setBody(""); setErr(null);
  };
  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-medium leading-[1.15] text-[#eef0f5]"><NotebookPen size={20} strokeWidth={1.5} className="text-[#8b95a7]" /> My notes</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#a3a9b8]">Your own notes, separate from CS chapter content. Saved to your account</p>
      <form className="dash-panel mt-6 space-y-4 p-6" onSubmit={submit} noValidate>
        <div>
          <label className="dash-label" htmlFor="nt">Note title</label>
          <input id="nt" className="dash-input" value={title} onChange={e => { setTitle(e.target.value); if (err) setErr(null); }} placeholder="Doubts to ask in class" aria-invalid={Boolean(err)} aria-describedby={err ? "nt-err" : undefined} />
          {err && <p id="nt-err" role="alert" className="mt-1.5 text-xs text-rose-300">{err}</p>}
        </div>
        <div><label className="dash-label" htmlFor="nb">Note</label><textarea id="nb" className="dash-input min-h-24" value={body} onChange={e => setBody(e.target.value)} placeholder="Write in your own words" /></div>
        <button className="dash-btn-primary" type="submit">Save note</button>
      </form>
      <div className="mt-6">
        {notes.length === 0 ? <EmptyState title="No personal notes yet" body="Capture doubts and reminders here as you study. Your notes stay separate from chapter content" />
          : <div className="grid gap-4 md:grid-cols-2">{notes.map(n => (
            <article key={n.id} className="dash-panel p-5">
              <div className="flex items-start justify-between gap-3"><h2 className="text-sm font-medium text-[#eef0f5]">{n.title}</h2>
              <button onClick={() => deleteNote(n.id)} aria-label="Delete note" className="grid min-h-11 min-w-11 place-items-center rounded-md lg:min-h-9 lg:min-w-9 text-[#8b95a7] transition-colors duration-150 hover:text-[#eef0f5]"><Trash2 size={16} strokeWidth={1.5} /></button></div>
              {n.body && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#a3a9b8]">{n.body}</p>}
              <p className="mt-3 text-xs text-[#8b95a7] tabular-nums">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
            </article>))}</div>}
      </div>
    </div>
  );
}
