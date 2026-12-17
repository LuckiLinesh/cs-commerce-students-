"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, Menu, X, LayoutDashboard, Shield } from "lucide-react";
import { Logo } from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { useStore } from "@/lib/store";

export default function Navbar() {
  const { user } = useStore();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/classes/11", label: "Class 11" },
    { href: "/classes/12", label: "Class 12" },
    { href: "/#subjects", label: "Subjects" },
    { href: "/#faq", label: "FAQ" },
  ];
  const search = () => window.dispatchEvent(new Event("cs:search"));
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6">
        <div className="glass-soft flex items-center justify-between gap-3 rounded-full py-2 pl-4 pr-2.5">
          <Link href="/" className="shrink-0"><Logo size={34} /></Link>
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="btn-quiet !min-h-9 rounded-full !text-sm !font-medium text-[var(--fg-2)] hover:text-[var(--fg)]">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={search}
              className="hidden min-h-9 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--fill)] px-3 text-xs font-medium text-[var(--muted)] transition-colors duration-150 hover:text-[var(--fg)] sm:inline-flex"
            >
              <Search size={14} aria-hidden /> Search
              <kbd className="rounded-md border border-[var(--line)] bg-[var(--surface)] px-1.5 py-0.5 font-sans text-[10px] text-[var(--muted)]">Ctrl K</kbd>
            </button>
            <div className="hidden md:block"><ThemeToggle compact /></div>
            {user?.role === "admin" && (
              <Link href="/admin" className="btn-ghost hidden !min-h-9 !rounded-full !px-3 !text-xs md:inline-flex"><Shield size={14} aria-hidden /> Admin</Link>
            )}
            {user ? (
              <Link href="/dashboard" className="btn-primary whitespace-nowrap !min-h-10 !rounded-full !px-4 !text-sm"><LayoutDashboard size={15} aria-hidden /> Dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="hidden min-h-10 items-center rounded-full px-3 text-sm font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)] sm:inline-flex">Log in</Link>
                <Link href="/signup" className="btn-primary whitespace-nowrap !min-h-10 !rounded-full !px-4 !text-sm">Get started</Link>
              </>
            )}
            <button className="grid h-10 w-10 place-items-center rounded-full text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)] lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
              {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
      </div>
      {open && (
        <nav className="glass mx-4 rounded-[22px] p-3 shadow-[var(--shadow-2)] lg:hidden" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">{l.label}</Link>
          ))}
          <button onClick={() => { setOpen(false); search(); }} className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 text-left text-[15px] font-medium text-[var(--accent)] transition-colors duration-150 hover:bg-[var(--fill)]"><Search size={17} aria-hidden /> Search subjects</button>
          {!user && <Link href="/login" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[15px] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">Log in</Link>}
          <div className="mt-2 border-t border-[var(--line)] px-2 pt-3">
            <p className="mb-2 text-xs font-medium text-[var(--muted)]">Appearance</p>
            <ThemeToggle />
          </div>
        </nav>
      )}
    </header>
  );
}
