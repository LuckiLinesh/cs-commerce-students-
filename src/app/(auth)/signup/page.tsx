"use client";
import Link from "next/link";
import { useState } from "react";
import GoogleButton, { OrDivider } from "@/components/GoogleButton";
import Turnstile from "@/components/Turnstile";
import { useStore } from "@/lib/store";
import { captchaEnabled } from "@/lib/captcha";

export default function Signup() {
  const { signUp, signInWithGoogle, configured } = useStore();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [captchaToken, setCaptchaToken] = useState(""); const [captchaKey, setCaptchaKey] = useState(0);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (name.trim().length < 2) return setErr("Please enter your full name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErr("Please enter a valid email address");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (pw !== pw2) return setErr("Passwords do not match");
    if (captchaEnabled && !captchaToken) return setErr("Please complete the verification check");
    setBusy(true);
    const res = await signUp(name, email, pw, captchaToken || undefined); setBusy(false);
    if (res.error) {
      setErr(res.error);
      if (captchaEnabled) { setCaptchaToken(""); setCaptchaKey(k => k + 1); }
      return;
    }
    if (res.recoveryCode) { setRecoveryCode(res.recoveryCode); return; }
    window.location.assign("/onboarding");
  };
  const google = async () => { setErr(""); const error = await signInWithGoogle(); if (error) setErr(error); };
  return (
    <section className="mx-auto flex min-h-[80vh] max-w-[440px] items-center px-4 py-12">
      <div className="card w-full p-6 sm:p-8">
        {recoveryCode ? (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Your recovery code</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">You are signed in. Save this code somewhere safe. It is the way back into your account if you forget your password. It is shown only once.</p>
            <p className="mt-5 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-4 text-center font-mono text-[24px] font-semibold tracking-[0.08em] text-[var(--fg)]" data-testid="recovery-code">{recoveryCode}</p>
            <p className="mt-3 text-base leading-[1.6] text-[var(--muted)]">You can create a new code later in Settings.</p>
            <button type="button" className="btn-primary mt-6 w-full justify-center" onClick={() => window.location.assign("/onboarding")}>Continue to setup</button>
          </>
        ) : (
          <>
            <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Create an account</h1>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">An account keeps your dashboard, planner, bookmarks and notes on every device. Reading and downloading notes does not need one.</p>
            {!configured && (
              <p role="alert" className="mt-5 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">
                Accounts are temporarily unavailable. Try again shortly.
              </p>
            )}
            {err && <p role="alert" className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">{err}</p>}
            <div className="mt-6"><GoogleButton onClick={google} disabled={!configured || busy} /></div>
            <OrDivider />
            <form onSubmit={submit} noValidate>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Aarav Sharma" required />
              <label className="label mt-4" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" required />
              <label className="label mt-4" htmlFor="pw">Password</label>
              <input id="pw" className="input" type="password" autoComplete="new-password" minLength={8} value={pw} onChange={e => setPw(e.target.value)} placeholder="At least 8 characters" required />
              <label className="label mt-4" htmlFor="pw2">Confirm password</label>
              <input id="pw2" className="input" type="password" autoComplete="new-password" minLength={8} value={pw2} onChange={e => setPw2(e.target.value)} placeholder="Repeat password" required />
              <Turnstile key={captchaKey} onToken={setCaptchaToken} />
              <button className="btn-primary mt-6 w-full justify-center" type="submit" disabled={!configured || busy}>{busy ? "Creating account." : "Create account"}</button>
            </form>
            <p className="mt-3 text-center text-[15px] leading-[1.6] text-[var(--muted)]">You are signed in straight away. No email confirmation step.</p>
            <p className="mt-3 text-center text-base text-[var(--muted)]">Already have an account? <Link href="/login" className="link-quiet">Log in</Link></p>
          </>
        )}
      </div>
    </section>
  );
}
