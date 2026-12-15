"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { supabase } from "@/lib/supabase";
/** Handles email-confirmation, Google OAuth, and password-reset redirects.
 *  Runs in the browser so the PKCE verifier (localStorage) is available. */
export default function AuthCallback() {
  const router = useRouter();
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") || "/dashboard";
      router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    };
    const fail = () => { if (!done) { done = true; router.replace("/login"); } };
    (async () => {
      if (!supabase) return fail();
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) return fail();
        return finish();
      }
      // Hash-token flow (older email templates): #access_token=...&refresh_token=...
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const access_token = hash.get("access_token"); const refresh_token = hash.get("refresh_token");
      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) return fail();
        return finish();
      }
      // Session may already exist (e.g. PKCE auto-exchange raced us)
      const { data } = await supabase.auth.getSession();
      if (data.session) return finish();
      fail();
    })();
  }, [router]);
  return (
    <section className="grid min-h-[85vh] place-items-center px-4 pt-28">
      <div className="text-center">
        <LogoMark size={56} className="mx-auto" />
        <p className="mt-5 text-sm text-[#a3a9b8]">Signing you in…</p>
      </div>
    </section>
  );
}
