import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";
import { consumeAttempt, tooMany, waitMessage } from "@/lib/auth-rate-limit";

const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_SECONDS = 15 * 60;

/** Server-side password sign-in. The Supabase SDK sets the session cookies on this
 *  response (Set-Cookie), so tokens never have to be written by client JavaScript.
 *  Attempts are counted per account (email): 10 per 15 minutes. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiJson({ error: "Invalid request" }, 400);
  }
  const email = readString(body.email, 254);
  const password = typeof body.password === "string" && body.password.length <= 200 ? body.password : null;
  const captchaToken = readString(body.captchaToken, 4096) ?? undefined;
  if (!email || !isEmail(email) || !password) return apiJson({ error: "Enter a valid email and password" }, 400);

  const accountKey = email.trim().toLowerCase();
  const limit = await consumeAttempt("login", accountKey, LOGIN_LIMIT, LOGIN_WINDOW_SECONDS);
  if (!limit.allowed) {
    logAuthEvent({ event: "login_rate_limited", traceId: request.headers.get("x-trace-id") });
    return tooMany(waitMessage("Too many login attempts for this account.", limit.retryAfter), limit.retryAfter);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
    options: captchaToken ? { captchaToken } : undefined,
  });
  if (error) {
    logAuthEvent({ event: "login_failed", traceId: request.headers.get("x-trace-id"), reason: error.code || error.status });
    return apiJson({ error: "Email or password is incorrect" }, 401);
  }
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", msg: "auth", event: "login_ok", traceId: request.headers.get("x-trace-id") }));
  return apiJson({ ok: true });
}
