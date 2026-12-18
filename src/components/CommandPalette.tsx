"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { SUBJECTS } from "@/lib/subjects";
export default function CommandPalette() {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(o => !o); } if (e.key === "Escape") setOpen(false); };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey); window.addEventListener("cs:search", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("cs:search", onOpen); };
  }, []);
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const subs = SUBJECTS.filter(s => !needle || s.name.toLowerCase().includes(needle)).slice(0, 6)
      .map(s => ({ label: s.name, sub: `Subject · Class ${s.classes.join(" & ")}`, href: `/classes/${s.classes[0]}/subjects/${s.slug}` }));
    const pages = [
      { label: "Student Dashboard", sub: "Your learning home", href: "/dashboard" },
      { label: "Class 11", sub: "Subjects & chapters", href: "/classes/11" },
      { label: "Class 12", sub: "Subjects & chapters", href: "/classes/12" },
      { label: "Study Planner", sub: "Plan & revision calendar", href: "/dashboard/planner" },
      { label: "My Notes", sub: "Personal notes", href: "/dashboard/notes" },
      { label: "Bookmarks", sub: "Saved items", href: "/dashboard/bookmarks" },
      { label: "Settings", sub: "Profile & preferences", href: "/dashboard/settings" },
    ].filter(p => !needle || (p.label + p.sub).toLowerCase().includes(needle));
    return [...subs, ...pages].slice(0, 9);
  }, [q]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-4 pt-24 backdrop-blur-sm dark:bg-black/60" role="dialog" aria-modal="true" aria-label="Search CS" onClick={() => setOpen(false)}>
      <div className="glass w-full max-w-xl overflow-hidden rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="grabber" aria-hidden="true" />
        <div className="flex min-h-11 items-center gap-3 border-b border-[var(--line)] px-5 py-3"><Search className="text-[var(--muted)]" size={19} aria-hidden /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search subjects, pages…" className="w-full bg-transparent text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none" aria-label="Search" /><button onClick={() => setOpen(false)} aria-label="Close search" className="text-[var(--muted)] hover:text-[var(--fg)]"><X size={18} /></button><kbd className="hidden rounded border border-[var(--line)] px-1.5 text-[10px] text-[var(--muted)] sm:block">ESC</kbd></div>
        <div className="max-h-[340px] overflow-auto p-2">
          {results.length === 0 && <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">Nothing found for “{q}”. Try a subject name.</p>}
          {results.map(r => <button key={r.href + r.label} onClick={() => { setOpen(false); router.push(r.href); }} className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition-colors duration-150 hover:bg-[var(--fill)]"><span><span className="block text-sm font-semibold text-[var(--fg)]">{r.label}</span><span className="block text-xs text-[var(--muted)]">{r.sub}</span></span><span className="text-[var(--muted)]" aria-hidden>→</span></button>)}
        </div>
        <p className="border-t border-[var(--line)] px-5 py-3 text-[11px] text-[var(--muted)]">Tip: press Ctrl + K anywhere. Chapter content will be searchable once added.</p>
      </div>
    </div>
  );
}
