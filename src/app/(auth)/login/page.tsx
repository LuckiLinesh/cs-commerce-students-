"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";
import GoogleButton, { OrDivider } from "@/components/GoogleButton";
import Turnstile from "@/components/Turnstile";
import { useStore } from "@/lib/store";
import { captchaEnabled } from "@/lib/captcha";
export default function Login() {
  const { signIn, signInWithGoogle, configured } = useStore();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(""); const [captchaKey, setCaptchaKey] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("auth_error");
    if (reason === "google") setNotice("Google sign-in failed. Please try email instead.");
    else if (reason === "1") setNotice("That sign-in link is invalid or has expired. Please try again.");
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!email.trim()) { setErr("Please enter your email address"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr("Please enter a valid email address"); return; }
    if (!pw) { setErr("Please enter your password"); return; }
    if (captchaEnabled && !captchaToken) { setErr("Please complete the verification check"); return; }
    setBusy(true);
    const error = await signIn(email, pw, captchaToken || undefined); setBusy(false);
    if (error) {
      setErr(error);
      if (captchaEnabled) { setCaptchaToken(""); setCaptchaKey(k => k + 1); }
      return;
    }
    const raw = new URLSearchParams(window.location.search).get("next");
    const next = raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") && !/[\r\n]/.test(raw) ? raw : "/dashboard";
    // Full navigation so the server sees the freshly set session cookies immediately.
    window.location.assign(next);
  };
  const google = async () => { setErr(""); const error = await signInWithGoogle(); if (error) setErr(error); };
  return (
    <section className="mx-auto flex min-h-[92vh] max-w-[360px] items-center px-4 pb-16 pt-24">
      <div className="glass w-full rounded-[20px] p-8">
        <LogoMark size={52} className="mx-auto" />
        <h1 className="mt-4 text-center font-display text-[length:var(--type-title)] text-[var(--fg)]">Log in to CS</h1>
        <p className="mt-1 text-center text-sm text-[var(--muted)]">Your subjects, planner and notes — on every device</p>
        {!configured && (
          <p role="alert" className="mt-5 rounded-2xl border border-[var(--warn)]/30 bg-[var(--fill)] px-4 py-3 text-sm leading-relaxed text-[var(--warn)]">
            Accounts are temporarily unavailable. Please try again shortly.
          </p>
        )}
        {notice && !err && <p role="status" className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-sm text-[var(--fg)]">{notice}</p>}
        {err && <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)]/30 bg-[var(--fill)] px-4 py-3 text-sm text-[var(--danger)]">{err}</p>}
        <div className="mt-6"><GoogleButton onClick={google} disabled={!configured || busy} /></div>
        <OrDivider />
        <form onSubmit={submit} noValidate>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" required />
          <label className="label mt-4" htmlFor="pw">Password</label>
          <input id="pw" className="input" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Your password" required />
          <div className="mt-3 text-right"><Link href="/forgot-password" className="text-xs font-medium text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-colors duration-150 hover:decoration-[var(--fg)]">Forgot password?</Link></div>
          <Turnstile key={captchaKey} onToken={setCaptchaToken} />
          <button className="btn-primary mt-4 w-full justify-center" type="submit" disabled={!configured || busy}>{busy ? "Logging in…" : "Continue with email"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-[var(--muted)]">New to CS? <Link href="/signup" className="link-quiet">Create an account</Link></p>
      </div>
    </section>
  );
}
