"use client";
import Link from "next/link";
import { useState } from "react";
import Turnstile from "@/components/Turnstile";
import { useStore } from "@/lib/store";
import { captchaEnabled } from "@/lib/captcha";

export default function Forgot() {
  const { sendReset, configured } = useStore();
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(""); const [captchaKey, setCaptchaKey] = useState(0);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr("Please enter a valid email address"); return; }
    if (captchaEnabled && !captchaToken) { setErr("Please complete the verification check"); return; }
    setBusy(true);
    const error = await sendReset(email, captchaToken || undefined); setBusy(false);
    if (error) {
      setErr(error);
      if (captchaEnabled) { setCaptchaToken(""); setCaptchaKey(k => k + 1); }
      return;
    }
    setSent(true);
  };
  return (
    <section className="mx-auto flex min-h-[80vh] max-w-[440px] items-center px-4 py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="font-display text-[30px] font-semibold leading-tight text-[var(--fg)]">Reset your password</h1>
        {sent ? (
          <p role="status" className="mt-3 text-base leading-[1.6] text-[var(--muted)]">If an account exists for <span className="font-semibold text-[var(--fg)]">{email}</span>, a reset link is on its way. Open it to choose a new password.</p>
        ) : (
          <>
            <p className="mt-2 text-base leading-[1.6] text-[var(--muted)]">Enter your email and we will send a reset link. If an email does not arrive, use your recovery code instead.</p>
            {err && <p role="alert" className="mt-4 rounded-[12px] border border-[var(--line)] bg-[var(--fill)] px-4 py-3 text-base leading-[1.6] text-[var(--fg)]">{err}</p>}
            <form onSubmit={submit} noValidate>
              <label className="label mt-6" htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" required />
              <Turnstile key={captchaKey} onToken={setCaptchaToken} />
              <button className="btn-primary mt-5 w-full justify-center" type="submit" disabled={!configured || busy}>{busy ? "Sending." : "Send reset link"}</button>
            </form>
          </>
        )}
        <div className="mt-6 border-t border-[var(--line)] pt-5">
          <Link href="/reset-password" className="link-quiet text-base">Reset with a recovery code</Link>
          <p className="mt-2 text-[15px] leading-[1.6] text-[var(--muted)]">No email needed. Use the code shown when you created your account, or create one in Settings while logged in.</p>
        </div>
        <p className="mt-5 text-center text-base text-[var(--muted)]"><Link href="/login" className="link-quiet">Back to log in</Link></p>
      </div>
    </section>
  );
}
