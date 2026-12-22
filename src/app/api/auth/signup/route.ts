import type { NextRequest } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";
import { clientIp, consumeAttempt, tooMany, waitMessage } from "@/lib/auth-rate-limit";
import { generateRecoveryCode, saveRecoveryCode } from "@/lib/recovery";

const SIGNUP_LIMIT = 5;
const SIGNUP_WINDOW_SECONDS = 60 * 60;

/** Creates the account confirmed (no email step) with the service role, signs the
 *  student in straight away by setting the session cookies, and hands back a one-time
 *  recovery code for password recovery without email. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiJson({ error: "Invalid request" }, 400);
  }
  const name = readString(body.name, 80);
  const email = readString(body.email, 254);
  const password = typeof body.password === "string" ? body.password : null;
  if (!name || name.length < 2) return apiJson({ error: "Please enter your full name" }, 400);
  if (!email || !isEmail(email)) return apiJson({ error: "Please enter a valid email address" }, 400);
  if (!password || password.length < 8) return apiJson({ error: "Password must be at least 8 characters" }, 400);
  if (password.length > 200) return apiJson({ error: "Password must be at most 200 characters" }, 400);

  const ip = clientIp(request);
  const limit = await consumeAttempt("signup", ip, SIGNUP_LIMIT, SIGNUP_WINDOW_SECONDS);
  if (!limit.allowed) {
    logAuthEvent({ event: "signup_rate_limited", traceId: request.headers.get("x-trace-id") });
    return tooMany(waitMessage("Too many signup attempts from this connection.", limit.retryAfter), limit.retryAfter);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    logAuthEvent({ event: "signup_failed", reason: "service_role_missing", traceId: request.headers.get("x-trace-id") });
    return apiJson({ error: "Accounts are temporarily unavailable. Try again shortly." }, 503);
  }

  const cleanEmail = email.trim().toLowerCase();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error || !created.user) {
    const code = error?.code || "";
    const msg = (error?.message || "").toLowerCase();
    logAuthEvent({ event: "signup_failed", traceId: request.headers.get("x-trace-id"), reason: code || error?.status });
    if (code === "email_exists" || code === "user_already_exists" || msg.includes("already been registered") || msg.includes("already exists")) {
      return apiJson({ error: "An account with this email already exists. Log in instead" }, 409);
    }
    if (code === "weak_password" || msg.includes("password")) {
      return apiJson({ error: "Use a password with at least 8 characters" }, 400);
    }
    return apiJson({ error: "Could not create the account. Try again." }, 400);
  }

  const userId = created.user.id;
  let recoveryCode: string | null = null;
  const candidate = generateRecoveryCode();
  const saved = await saveRecoveryCode(admin, userId, cleanEmail, candidate);
  if (saved) recoveryCode = candidate;
  else logAuthEvent({ event: "recovery_code_save_failed", userId });

  // Set the session cookies through the cookie-bound client so the student is signed in.
  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
  if (signInError) {
    logAuthEvent({ event: "signup_signin_failed", userId, reason: signInError.code || signInError.status });
    return apiJson({ ok: true, recoveryCode });
  }
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", msg: "auth", event: "signup_ok", userId, emailConfirmed: true, traceId: request.headers.get("x-trace-id") }));
  return apiJson({ ok: true, recoveryCode });
}
