import type { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";
import { consumeAttempt, tooMany, waitMessage } from "@/lib/auth-rate-limit";
import { generateRecoveryCode, normaliseRecoveryCode, recoveryCodeMatches, saveRecoveryCode } from "@/lib/recovery";

const RECOVER_LIMIT = 10;
const RECOVER_WINDOW_SECONDS = 15 * 60;

/** Password reset without email: email + recovery code + new password.
 *  On success the password changes, the code is rotated, and the new code is returned once. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiJson({ error: "Invalid request" }, 400);
  }
  const email = readString(body.email, 254);
  const code = readString(body.code, 64);
  const password = typeof body.password === "string" && body.password.length <= 200 ? body.password : null;
  if (!email || !isEmail(email)) return apiJson({ error: "Please enter a valid email address" }, 400);
  if (!code || normaliseRecoveryCode(code).length !== 12) return apiJson({ error: "Enter your 12-character recovery code" }, 400);
  if (!password || password.length < 8) return apiJson({ error: "Password must be at least 8 characters" }, 400);

  const cleanEmail = email.trim().toLowerCase();
  const limit = await consumeAttempt("recover", cleanEmail, RECOVER_LIMIT, RECOVER_WINDOW_SECONDS);
  if (!limit.allowed) {
    logAuthEvent({ event: "recover_rate_limited", traceId: request.headers.get("x-trace-id") });
    return tooMany(waitMessage("Too many recovery attempts for this account.", limit.retryAfter), limit.retryAfter);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return apiJson({ error: "Accounts are temporarily unavailable. Try again shortly." }, 503);

  const { data: row, error: lookupError } = await admin
    .from("recovery_codes")
    .select("user_id, code_hash")
    .eq("email", cleanEmail)
    .maybeSingle();
  if (lookupError) {
    logAuthEvent({ event: "recover_lookup_failed", reason: lookupError.code || lookupError.message });
    return apiJson({ error: "Could not reset the password. Try again." }, 500);
  }
  const stored = row as { user_id: string; code_hash: string } | null;
  if (!stored || !recoveryCodeMatches(code, stored.code_hash)) {
    logAuthEvent({ event: "recover_failed", traceId: request.headers.get("x-trace-id") });
    return apiJson({ error: "The email or recovery code is not correct" }, 401);
  }

  const { error: updateError } = await admin.auth.admin.updateUserById(stored.user_id, { password });
  if (updateError) {
    logAuthEvent({ event: "recover_update_failed", userId: stored.user_id, reason: updateError.code || updateError.status });
    const msg = (updateError.message || "").toLowerCase();
    if (msg.includes("password")) return apiJson({ error: "Use a password with at least 8 characters" }, 400);
    return apiJson({ error: "Could not reset the password. Try again." }, 400);
  }

  // Rotate the recovery code so the used one stops working.
  const nextCode = generateRecoveryCode();
  const rotated = await saveRecoveryCode(admin, stored.user_id, cleanEmail, nextCode);
  if (!rotated) logAuthEvent({ event: "recover_rotate_failed", userId: stored.user_id });
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", msg: "auth", event: "recover_ok", userId: stored.user_id, method: "recovery_code", traceId: request.headers.get("x-trace-id") }));
  return apiJson({ ok: true, recoveryCode: rotated ? nextCode : null });
}
