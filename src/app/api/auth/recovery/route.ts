import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson, logAuthEvent } from "@/lib/api";
import { consumeAttempt, tooMany, waitMessage } from "@/lib/auth-rate-limit";
import { generateRecoveryCode, saveRecoveryCode } from "@/lib/recovery";

/** Creates a fresh recovery code for the signed-in student. The plain code is returned
 *  once and only its hash is stored. Replaces any previous code. */
export async function POST() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || !user.email) return apiJson({ error: "Log in to create a recovery code" }, 401);

  const limit = await consumeAttempt("recovery_new", user.id, 5, 60 * 60);
  if (!limit.allowed) {
    return tooMany(waitMessage("Too many recovery codes requested.", limit.retryAfter), limit.retryAfter);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return apiJson({ error: "Accounts are temporarily unavailable. Try again shortly." }, 503);

  const code = generateRecoveryCode();
  const saved = await saveRecoveryCode(admin, user.id, user.email, code);
  if (!saved) {
    logAuthEvent({ event: "recovery_code_save_failed", userId: user.id });
    return apiJson({ error: "Could not create a recovery code. Try again." }, 500);
  }
  return apiJson({ ok: true, recoveryCode: code });
}
