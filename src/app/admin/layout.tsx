"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { Logo } from "@/components/Logo";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, ready } = useStore(); const router = useRouter();
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready) return <div className="grid min-h-[70vh] place-items-center pt-32 text-slate-300">Checking access…</div>;
  if (!user) return null;
  if (user.role !== "admin") return (
    <section className="mx-auto max-w-xl px-4 pb-24 pt-40 text-center">
      <div className="glass rounded-[28px] p-9">
        <ShieldAlert className="mx-auto text-rose-300" size={40} />
        <h1 className="mt-4 font-display text-3xl font-extrabold text-white">Admins only</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">You’re signed in as a student ({user.email}), so the admin area is locked. In production this is enforced by database row-level security + role checks — students can never reach these routes or data.</p>
        <p className="mt-4 rounded-2xl bg-white/[0.04] px-4 py-3 text-xs text-slate-300">To become an admin, run the promote-account SQL in <span className="font-bold text-white">docs/GO_LIVE.md</span> for your email, then log in again.</p>
        <Link href="/dashboard" className="btn-primary mt-6 text-sm">Back to my dashboard</Link>
      </div>
    </section>
  );
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><Logo size={38} /><div className="flex gap-2"><Link href="/dashboard" className="btn-ghost text-sm">Student view</Link><span className="rounded-full bg-rose-400/15 px-3 py-2 text-xs font-bold text-rose-100">ADMIN · {user.email}</span></div></div>
      {children}
    </div>
  );
}
