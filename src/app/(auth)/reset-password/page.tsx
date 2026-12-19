"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
export default function Reset() {
  const { updatePassword, user, ready } = useStore(); const router = useRouter();
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [done, setDone] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (pw !== pw2) return setErr("Passwords do not match");
    setBusy(true);
    const error = await updatePassword(pw); setBusy(false);
    if (error) { setErr(error); return; }
    setDone(true);
  };
  return (
    <section className="mx-auto flex min-h-[92vh] max-w-[360px] items-center px-4 pb-16 pt-24">
      <div className="glass w-full rounded-[20px] p-8">
        <LogoMark size={52} className="mx-auto" />
        <h1 className="mt-4 text-center font-display text-[length:var(--type-title)] text-[var(--fg)]">Set a new password</h1>
        {done ? (<><CheckCircle2 className="mx-auto mt-6 text-[var(--muted)]" size={36} aria-hidden /><p className="mt-3 text-center text-sm text-[var(--muted)]">Password updated. <button onClick={() => router.push("/dashboard")} className="link-quiet">Go to your dashboard</button></p></>)
        : !ready ? <p className="mt-6 text-center text-sm text-[var(--muted)]">Checking your reset link…</p>
        : !user ? (<p className="mt-3 text-center text-sm leading-relaxed text-[var(--muted)]">This page needs a valid reset link from your email. <Link href="/forgot-password" className="link-quiet">Request a new link</Link></p>)
        : (<form onSubmit={submit} noValidate>{err && <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)]/30 bg-[var(--fill)] px-4 py-3 text-sm text-[var(--danger)]">{err}</p>}
          <label className="label mt-6" htmlFor="pw">New password</label>
          <input id="pw" className="input" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="At least 8 characters" minLength={8} required />
          <label className="label mt-4" htmlFor="pw2">Confirm new password</label>
          <input id="pw2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} placeholder="Repeat password" required />
          <button className="btn-primary mt-6 w-full justify-center" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button></form>)}
      </div>
    </section>
  );
}
