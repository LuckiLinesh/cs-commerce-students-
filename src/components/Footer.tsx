import Link from "next/link";
import { Logo, LogoMark, AppIcon } from "./Logo";
export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-navy-950/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">
        <div className="md:col-span-2"><Logo /><p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">CS is a premium learning platform for CBSE Class 11 and 12 commerce students. Study content is being added subject by subject.</p><div className="mt-5 flex gap-3" aria-label="CS logo variants"><LogoMark size={40} /><AppIcon size={40} /></div></div>
        <nav aria-label="Classes"><h3 className="font-display font-bold text-white">Classes</h3><ul className="mt-3 space-y-2 text-sm text-slate-300"><li><Link className="hover:text-cyan-200" href="/classes/11">Class 11</Link></li><li><Link className="hover:text-cyan-200" href="/classes/12">Class 12</Link></li><li><Link className="hover:text-cyan-200" href="/#subjects">All subjects</Link></li></ul></nav>
        <nav aria-label="Account"><h3 className="font-display font-bold text-white">Account</h3><ul className="mt-3 space-y-2 text-sm text-slate-300"><li><Link className="hover:text-cyan-200" href="/signup">Sign up</Link></li><li><Link className="hover:text-cyan-200" href="/login">Log in</Link></li><li><Link className="hover:text-cyan-200" href="/dashboard">Dashboard</Link></li><li><Link className="hover:text-cyan-200" href="/admin">Admin</Link></li></ul></nav>
      </div>
      <p className="border-t border-white/5 py-5 text-center text-xs text-slate-400">© {new Date().getFullYear()} CS · Commerce Students. Not affiliated with CBSE.</p>
    </footer>
  );
}
