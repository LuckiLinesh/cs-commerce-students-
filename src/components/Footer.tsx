import Link from "next/link";
import { Logo } from "./Logo";

const FOOT_LINK = "inline-flex min-h-10 items-center text-base text-[var(--muted)] hover:text-[var(--fg)] hover:underline";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <Logo size={38} />
        </div>
        <nav aria-label="Library">
          <h2 className="text-base font-semibold text-[var(--fg)]">Library</h2>
          <ul className="mt-2 space-y-1">
            <li><Link className={FOOT_LINK} href="/classes/11">Class 11</Link></li>
            <li><Link className={FOOT_LINK} href="/classes/12">Class 12</Link></li>
            <li><Link className={FOOT_LINK} href="/classes/12/papers">PYQs</Link></li>
          </ul>
        </nav>
        <nav aria-label="Account">
          <h2 className="text-base font-semibold text-[var(--fg)]">Account</h2>
          <ul className="mt-2 space-y-1">
            <li><Link className={FOOT_LINK} href="/signup">Sign up</Link></li>
            <li><Link className={FOOT_LINK} href="/login">Log in</Link></li>
            <li><Link className={FOOT_LINK} href="/dashboard">Dashboard</Link></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-[var(--line)] px-4 py-5 text-center text-[15px] text-[var(--muted)]">
        &copy; {new Date().getFullYear()} CS, Commerce Students. Not affiliated with CBSE.
      </p>
    </footer>
  );
}
