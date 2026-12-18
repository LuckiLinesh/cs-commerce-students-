import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { safeNext } from "@/lib/redirect";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/** Relative redirect keeps the browser on the public origin even when a reverse proxy
 *  terminates TLS and the internal request URL contains a private host/port. */
function redirect(location: string): NextResponse {
  return new NextResponse(null, { status: 307, headers: { location } });
}

function logFailure(msg: string, details: Record<string, unknown>) {
  // Structured, identifier-only log line: never write auth codes, token hashes or cookies.
  console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", msg, ...details }));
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

  // Supabase forwards OAuth provider failures with ?error=…&error_code=…&error_description=…
  // (for example access_denied when the student closes the Google consent screen).
  const providerError = url.searchParams.get("error");
  const providerErrorCode = url.searchParams.get("error_code");
  const providerErrorDescription = url.searchParams.get("error_description");
  const oauthFailed = Boolean(providerError || providerErrorCode || providerErrorDescription);
  let failed = false;

  if (oauthFailed) {
    logFailure("auth_callback_oauth_error", {
      error: providerError,
      errorCode: providerErrorCode,
      errorDescription: providerErrorDescription,
    });
  } else {
    try {
      const supabase = await createSupabaseServerClient();
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          failed = true;
          logFailure("auth_callback_code_exchange_failed", {
            code: error.code,
            status: error.status,
            error: error.message,
          });
        }
      } else if (tokenHash && type && (OTP_TYPES as string[]).includes(type)) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
        if (error) {
          failed = true;
          logFailure("auth_callback_otp_failed", {
            code: error.code,
            status: error.status,
            error: error.message,
            type,
          });
        }
      } else {
        const { data, error } = await supabase.auth.getUser();
        if (!data.user) {
          failed = true;
          logFailure("auth_callback_no_session", { status: error?.status, error: error?.message });
        }
      }
    } catch (err) {
      failed = true;
      logFailure("auth_callback_exception", { error: err instanceof Error ? err.message : String(err) });
    }
  }

  if (oauthFailed) return redirect("/login?auth_error=google");
  if (failed) return redirect("/login?auth_error=1");
  return redirect(next);
}
