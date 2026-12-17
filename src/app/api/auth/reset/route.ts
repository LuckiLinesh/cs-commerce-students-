import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { siteOrigin } from "@/lib/site";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";

/** Sends a password-recovery email. Always answers generically so the endpoint cannot
 *  be used to discover which email addresses have an account. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiJson({ error: "Invalid request" }, 400);
  }
  const email = readString(body.email, 254);
  const captchaToken = readString(body.captchaToken, 4096) ?? undefined;
  if (!email || !isEmail(email)) return apiJson({ error: "Please enter a valid email address" }, 400);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteOrigin(request)}/auth/callback?next=/reset-password`,
    ...(captchaToken ? { captchaToken } : {}),
  });
  if (error) {
    logAuthEvent({ event: "reset_request_failed", traceId: request.headers.get("x-trace-id"), reason: error.code || error.status });
    // Deliberately generic: never reveal whether the address exists.
    return apiJson({ ok: true });
  }
  return apiJson({ ok: true });
}
