"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import GoogleButton, { OrDivider } from "@/components/GoogleButton";
import Turnstile from "@/components/Turnstile";
import { useStore } from "@/lib/store";
import { captchaEnabled } from "@/lib/captcha";
export default function Signup() {
  const { signUp, signInWithGoogle, configured } = useStore(); const router = useRouter();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [verifyEmail, setVerifyEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState(""); const [captchaKey, setCaptchaKey] = useState(0);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (name.trim().length < 2) return setErr("Please enter your full name");
    if (!email.includes("@")) return setErr("Please enter a valid email address");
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
    if (res.needsVerification) { setVerifyEmail(email.trim()); return; }
    router.push("/onboarding");
  };
  const google = async () => { setErr(""); const error = await signInWithGoogle(); if (error) setErr(error); };
  return (
    <section className="mx-auto flex min-h-[92vh] max-w-[360px] items-center px-4 pb-16 pt-24">
      <div className="glass w-full rounded-[20px] p-8">
        <LogoMark size={52} className="mx-auto" />
        {verifyEmail ? (
          <>
            <MailCheck className="mx-auto mt-6 text-[var(--muted)]" size={36} aria-hidden />
            <h1 className="mt-4 text-center font-display text-[length:var(--type-title)] text-[var(--fg)]">Check your inbox</h1>
            <p className="mt-3 text-center text-sm leading-relaxed text-[var(--muted)]">We sent a confirmation link to <span className="font-semibold text-[var(--fg)]">{verifyEmail}</span>. Click it to verify your account, then log in. Check spam if you don’t see it</p>
            <Link href="/login" className="btn-primary mt-6 w-full justify-center">Go to log in</Link>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-center font-display text-[length:var(--type-title)] text-[var(--fg)]">Create your CS account</h1>
            <p className="mt-1 text-center text-sm text-[var(--muted)]">Free for Class 11 &amp; 12 commerce students</p>
            {!configured && (
              <p role="alert" className="mt-5 rounded-2xl border border-[var(--warn)]/30 bg-[var(--fill)] px-4 py-3 text-sm leading-relaxed text-[var(--warn)]">
                Accounts are temporarily unavailable. Please try again shortly.
              </p>
            )}
            {err && <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)]/30 bg-[var(--fill)] px-4 py-3 text-sm text-[var(--danger)]">{err}</p>}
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
              <button className="btn-primary mt-6 w-full justify-center" type="submit" disabled={!configured || busy}>{busy ? "Creating account…" : "Continue with email"}</button>
            </form>
            <p className="mt-4 text-center text-xs text-[var(--muted)]">We’ll email you a confirmation link to verify this address</p>
            <p className="mt-3 text-center text-sm text-[var(--muted)]">Already have an account? <Link href="/login" className="link-quiet">Log in</Link></p>
          </>
        )}
      </div>
    </section>
  );
}
