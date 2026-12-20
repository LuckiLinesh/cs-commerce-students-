"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, LayoutDashboard, Shield } from "lucide-react";
import { Logo } from "./Logo";
import { useStore } from "@/lib/store";

export default function Navbar() {
  const { user } = useStore();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/classes/11", label: "Class 11" },
    { href: "/classes/12", label: "Class 12" },
    { href: "/classes/12/papers", label: "Papers" },
    { href: "/search", label: "Search" },
  ];
  const mobileLinks = [
    ...links,
    { href: "/#start-here", label: "Start here" },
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop/tablet controls. Hidden as a group on phones so button display rules cannot push the menu button off-screen. */}
            <div className="hidden items-center gap-1.5 sm:gap-2 md:flex">
              <button
                onClick={search}
                className="hidden min-h-9 items-center rounded-full border border-[var(--line)] px-3 text-xs font-medium text-[var(--muted)] transition-colors duration-150 hover:bg-[var(--fill)] hover:text-[var(--fg)] md:inline-flex"
              >
                <span className="sr-only">Search </span>
                <kbd className="font-sans tracking-wide">Ctrl K</kbd>
              </button>
              {user?.role === "admin" && (
                <Link href="/admin" className="btn-ghost !min-h-9 !rounded-full !px-3 !text-xs"><Shield size={14} aria-hidden /> Admin</Link>
              )}
              {user ? (
                <Link href="/dashboard" className="btn-quiet whitespace-nowrap !min-h-10 !rounded-full !px-3.5 !text-sm"><LayoutDashboard size={15} aria-hidden /> Dashboard</Link>
              ) : (
                <>
                  <Link href="/login" className="btn-quiet !min-h-10 rounded-full !px-3.5 !text-sm">Log in</Link>
                  <Link href="/signup" className="btn-quiet whitespace-nowrap !min-h-10 rounded-full !px-3.5 !text-sm font-semibold">Get started</Link>
                </>
              )}
            </div>
            <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)] lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
              {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
      </div>
      {open && (
        <nav className="glass mx-4 max-h-[calc(100dvh-96px)] overflow-y-auto rounded-[20px] p-3 shadow-[var(--shadow-2)] lg:hidden" aria-label="Mobile">
          {mobileLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[var(--body-size)] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">{l.label}</Link>
          ))}
          <button onClick={() => { setOpen(false); search(); }} className="block w-full rounded-2xl px-4 py-3 text-left text-[var(--body-size)] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">Search</button>
          {user ? (
            <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[var(--body-size)] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">Dashboard</Link>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[var(--body-size)] font-medium text-[var(--fg)] transition-colors duration-150 hover:bg-[var(--fill)]">Log in</Link>
          )}
        </nav>
      )}
    </header>
  );
}
