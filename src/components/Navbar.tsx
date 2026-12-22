"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/classes/11", label: "Class 11" },
  { href: "/classes/12", label: "Class 12" },
  { href: "/classes/12/papers", label: "PYQs" },
  { href: "/search", label: "Search" },
];

const MOBILE_LINK = "flex min-h-12 items-center rounded-lg px-2 py-3 text-base font-medium text-[var(--fg)] hover:bg-[var(--fill)]";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--surface)]">
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <Logo size={34} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-[var(--fg)] hover:bg-[var(--fill)] ${active ? "underline decoration-2 underline-offset-8" : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/dashboard"
            className="ml-1 inline-flex min-h-11 items-center rounded-lg border border-[var(--line-strong)] px-3 text-base font-medium text-[var(--fg)] hover:bg-[var(--fill)]"
          >
            Dashboard
          </Link>
        </nav>

        <button
          type="button"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[var(--line)] text-[var(--fg)] hover:bg-[var(--fill)] md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <span aria-hidden="true" className="text-[22px] leading-none">{open ? "\u00d7" : "\u2630"}</span>
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-2 md:hidden" aria-label="Mobile">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={MOBILE_LINK}>
              {link.label}
            </Link>
          ))}
          <Link href="/dashboard" onClick={() => setOpen(false)} className={MOBILE_LINK}>
            Dashboard
          </Link>
        </nav>
      )}
    </header>
  );
}