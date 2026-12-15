"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, Menu, X, LayoutDashboard, Shield } from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "@/lib/store";
export default function Navbar() {
  const { user } = useStore(); const [open, setOpen] = useState(false);
  const links = [{ href: "/classes/11", label: "Class 11" }, { href: "/classes/12", label: "Class 12" }, { href: "/#subjects", label: "Subjects" }, { href: "/#faq", label: "FAQ" }];
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6">
        <div className="glass-soft flex w-full items-center justify-between rounded-full py-2 pl-4 pr-3">
          <Link href="/" aria-label="CS home"><Logo size={36} /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {links.map(l => <Link key={l.href} href={l.href} className="rounded-full px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10">{l.label}</Link>)}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => window.dispatchEvent(new Event("cs:search"))} className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:border-cyan-300/50 sm:inline-flex" aria-label="Open search"><Search size={15} /> Search <kbd className="rounded border border-white/15 px-1 text-[10px]">Ctrl K</kbd></button>
            {user?.role === "admin" && <Link href="/admin" className="btn-ghost hidden !px-3 !py-2 text-xs md:inline-flex"><Shield size={14} /> Admin</Link>}
            {user ? <Link href="/dashboard" className="btn-primary whitespace-nowrap !px-4 !py-2 text-sm"><LayoutDashboard size={16} /> Dashboard</Link>
              : <><Link href="/login" className="hidden px-3 py-2 text-sm font-semibold text-white hover:text-cyan-200 sm:block">Log in</Link><Link href="/signup" className="btn-primary whitespace-nowrap !px-4 !py-2 text-sm">Get started</Link></>}
            <button className="rounded-full p-2 text-white lg:hidden" onClick={() => setOpen(o => !o)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
      </div>
      {open && (
        <nav className="mx-4 rounded-3xl border border-cyan-100/15 bg-navy-900/95 p-4 shadow-2xl backdrop-blur lg:hidden" aria-label="Mobile">
          {links.map(l => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 font-semibold text-white hover:bg-white/10">{l.label}</Link>)}
          <button onClick={() => { setOpen(false); window.dispatchEvent(new Event("cs:search")); }} className="flex w-full items-center gap-2 rounded-2xl px-4 py-3 font-semibold text-cyan-200 hover:bg-white/10"><Search size={17} /> Search subjects</button>
          {!user && <Link href="/login" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 font-semibold text-white hover:bg-white/10">Log in</Link>}
        </nav>
      )}
    </header>
  );
}
