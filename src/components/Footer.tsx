import Link from "next/link";
import { Logo, LogoMark, AppIcon } from "./Logo";
const FOOT_LINK = "transition-colors duration-150 hover:text-[var(--fg)]";
export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">
        <div className="md:col-span-2"><Logo /><p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--muted)]">CS is a calm learning workspace and free PDF notes library for CBSE Class 11 and 12 commerce students. Every file is free. No account needed.</p><div className="mt-5 flex gap-3" aria-label="CS logo variants"><LogoMark size={40} /><AppIcon size={40} /></div></div>
        <nav aria-label="Library"><h3 className="font-semibold text-[var(--fg)]">Library</h3><ul className="mt-3 space-y-2 text-sm text-[var(--muted)]"><li><Link className={FOOT_LINK} href="/classes/11">Class 11</Link></li><li><Link className={FOOT_LINK} href="/classes/12">Class 12</Link></li><li><Link className={FOOT_LINK} href="/classes/12/papers">Previous year papers</Link></li><li><Link className={FOOT_LINK} href="/search">Search notes</Link></li><li><Link className={FOOT_LINK} href="/#start-here">Start here</Link></li></ul></nav>
        <nav aria-label="Account"><h3 className="font-semibold text-[var(--fg)]">Account</h3><ul className="mt-3 space-y-2 text-sm text-[var(--muted)]"><li><Link className={FOOT_LINK} href="/signup">Sign up</Link></li><li><Link className={FOOT_LINK} href="/login">Log in</Link></li><li><Link className={FOOT_LINK} href="/dashboard">Dashboard</Link></li><li><Link className={FOOT_LINK} href="/admin">Admin</Link></li></ul></nav>
      </div>
      <p className="border-t border-[var(--line)] py-5 text-center text-xs text-[var(--muted)]">© {new Date().getFullYear()} CS · Commerce Students. Not affiliated with CBSE.</p>
    </footer>
  );
}
