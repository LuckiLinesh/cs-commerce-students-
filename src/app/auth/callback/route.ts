import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function safeNext(raw: string | null): string {
  if (!raw) return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/dashboard";
  return raw;
}

/** Server-side auth callback: exchanges the one-time code (PKCE) or token hash for a session
 *  and sets the session cookies on the response. Handles email confirmation, Google OAuth
 *  and password-recovery redirects. Redirect targets are restricted to same-origin paths. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = safeNext(url.searchParams.get("next"));
  let failed = Boolean(url.searchParams.get("error") || url.searchParams.get("error_description"));

  if (!failed) {
    try {
      const supabase = await createSupabaseServerClient();
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) failed = true;
      } else if (tokenHash && type && (OTP_TYPES as string[]).includes(type)) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
        if (error) failed = true;
      } else {
        const { data } = await supabase.auth.getUser();
        if (!data.user) failed = true;
      }
    } catch {
      failed = true;
    }
  }

  if (failed) {
    const fail = new URL("/login", url.origin);
    fail.searchParams.set("auth_error", "1");
    return NextResponse.redirect(fail);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
