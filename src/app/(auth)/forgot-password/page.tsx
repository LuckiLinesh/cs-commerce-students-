"use client";
import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "@/components/Logo";
import Turnstile from "@/components/Turnstile";
import { MailCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { captchaEnabled } from "@/lib/captcha";
export default function Forgot() {
  const { sendReset, configured } = useStore();
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(""); const [captchaKey, setCaptchaKey] = useState(0);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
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
    <section className="mx-auto flex min-h-[92vh] max-w-md items-center px-4 pb-20 pt-36">
      <div className="glass w-full rounded-[28px] p-8">
        <LogoMark size={52} className="mx-auto" />
        <h1 className="mt-4 text-center font-display text-3xl font-extrabold text-white">Forgot password?</h1>
        {sent ? (<><MailCheck className="mx-auto mt-6 text-cyan-300" size={36} /><p className="mt-3 text-center text-sm leading-relaxed text-slate-300">If an account exists for <span className="font-bold text-white">{email}</span>, a password reset link is on its way. Open it to choose a new password</p></>)
        : (<><p className="mt-1 text-center text-sm text-slate-300">Enter your email and we’ll send a reset link</p>
          {err && <p role="alert" className="mt-4 rounded-2xl border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{err}</p>}
          <form onSubmit={submit} noValidate>
            <label className="label mt-6" htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu" required />
            <Turnstile key={captchaKey} onToken={setCaptchaToken} />
            <button className="btn-primary mt-5 w-full justify-center" type="submit" disabled={!configured || busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </form></>)}
        <p className="mt-5 text-center text-sm text-slate-300"><Link href="/login" className="font-bold text-cyan-300">Back to log in</Link></p>
      </div>
    </section>
  );
}
