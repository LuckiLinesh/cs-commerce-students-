import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson } from "@/lib/api";

/** Sets a new password for the signed-in (recovery-session) user. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return apiJson({ error: "Invalid request" }, 400);
  }
  const password = typeof body.password === "string" && body.password.length <= 200 ? body.password : null;
  if (!password || password.length < 8) return apiJson({ error: "Password must be at least 8 characters" }, 400);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return apiJson({ error: "Your reset session has expired. Request a new reset link or use a recovery code." }, 401);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return apiJson({ error: "Could not update the password. Try again." }, 400);
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", msg: "auth", event: "password_updated", userId: data.user.id }));
  return apiJson({ ok: true });
}
