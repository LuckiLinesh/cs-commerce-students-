import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";
import { consumeAttempt, tooMany, waitMessage } from "@/lib/auth-rate-limit";
import { siteOrigin } from "@/lib/site";

const RESET_LIMIT = 5;
const RESET_WINDOW_SECONDS = 15 * 60;

/** Sends a password-recovery email when mail delivery is available. Always answers
 *  generically for unknown addresses so the endpoint cannot be used to discover accounts. */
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

  const limit = await consumeAttempt("reset", email.trim().toLowerCase(), RESET_LIMIT, RESET_WINDOW_SECONDS);
  if (!limit.allowed) {
    return tooMany(waitMessage("Too many reset requests for this address.", limit.retryAfter), limit.retryAfter);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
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
