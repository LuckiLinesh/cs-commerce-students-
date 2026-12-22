"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";

export default function Reset() {
  const { updatePassword, user, ready } = useStore();
  const [email, setEmail] = useState(""); const [code, setCode] = useState("");
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [done, setDone] = useState(false); const [sessionDone, setSessionDone] = useState(false);
  const [newCode, setNewCode] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  const submitSession = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (pw !== pw2) return setErr("Passwords do not match");
    setBusy(true);
    const error = await updatePassword(pw); setBusy(false);
    if (error) { setErr(error); return; }
    setSessionDone(true);
  };
  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErr("Please enter a valid email address");
    if (code.replace(/[^A-Za-z0-9]/g, "").length !== 12) return setErr("Enter your 12-character recovery code");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (pw !== pw2) return setErr("Passwords do not match");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/recover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.trim(), code: code.trim(), password: pw }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string; recoveryCode?: string | null };
      if (!res.ok) { setErr(data.error || "Could not reset the password. Try again."); return; }
      setNewCode(typeof data.recoveryCode === "string" ? data.recoveryCode : "");
      setDone(true);
    } catch {
      setErr("Could not reach the server. Check your connection and try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[80vh] max-w-[440px] items-center px-4 py-12">
      <div className="card w-full p-6 sm:p-8">
        {done ? (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Password updated</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Log in with your new password.</p>
            {newCode && (
              <>
                <h2 className="label mt-6">Your new recovery code</h2>
                <p className="text-base leading-[1.6] text-[var(--muted)]">The old code no longer works. Save this one somewhere safe. It is shown only once.</p>
                <p className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-4 text-center font-mono text-[24px] font-semibold tracking-[0.08em] text-[var(--fg)]" data-testid="recovery-code">{newCode}</p>
              </>
            )}
            <Link href="/login" className="btn-primary mt-6 w-full justify-center">Go to log in</Link>
          </>
        ) : sessionDone ? (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Password updated</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">You can open your dashboard with the new password from now on.</p>
            <button type="button" onClick={() => window.location.assign("/dashboard")} className="btn-primary mt-6 w-full justify-center">Go to your dashboard</button>
          </>
        ) : !ready ? (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Reset your password</h1>
            <p className="mt-3 text-base leading-[1.6] text-[var(--muted)]">Checking your reset link.</p>
          </>
        ) : user ? (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Set a new password</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Your reset link is valid. Choose a new password for {user.email}.</p>
            {err && <p role="alert" className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">{err}</p>}
            <form onSubmit={submitSession} noValidate>
              <label className="label mt-6" htmlFor="pw">New password</label>
              <input id="pw" className="input" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="At least 8 characters" minLength={8} required />
              <label className="label mt-4" htmlFor="pw2">Confirm new password</label>
              <input id="pw2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} placeholder="Repeat password" required />
              <button className="btn-primary mt-6 w-full justify-center" type="submit" disabled={busy}>{busy ? "Updating." : "Update password"}</button>
            </form>
          </>
        ) : (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Reset with a recovery code</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Enter your email, the recovery code from your signup and a new password. No email is needed.</p>
            {err && <p role="alert" className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">{err}</p>}
            <form onSubmit={submitCode} noValidate>
              <label className="label mt-6" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" required />
              <label className="label mt-4" htmlFor="code">Recovery code</label>
              <input id="code" className="input font-mono uppercase tracking-[0.06em]" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={e => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX" required />
              <label className="label mt-4" htmlFor="pw">New password</label>
              <input id="pw" className="input" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="At least 8 characters" minLength={8} required />
              <label className="label mt-4" htmlFor="pw2">Confirm new password</label>
              <input id="pw2" className="input" type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} placeholder="Repeat password" required />
              <button className="btn-primary mt-6 w-full justify-center" type="submit" disabled={busy}>{busy ? "Updating." : "Update password"}</button>
            </form>
            <p className="mt-5 text-center text-base text-[var(--muted)]"><Link href="/forgot-password" className="link-quiet">Send a reset email instead</Link></p>
          </>
        )}
      </div>
    </section>
  );
}
