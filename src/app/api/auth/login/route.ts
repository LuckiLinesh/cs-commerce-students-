import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";

/** Server-side password sign-in. The Supabase SDK sets the session cookies on this
 *  response (Set-Cookie), so tokens never have to be written by client JavaScript. */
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
  if (!email || !isEmail(email) || !password) return apiJson({ error: "Please enter a valid email and password" }, 400);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: captchaToken ? { captchaToken } : undefined,
  });
  if (error) {
    logAuthEvent({ event: "login_failed", traceId: request.headers.get("x-trace-id"), reason: error.code || error.status });
    return apiJson({ error: error.message }, 401);
  }
  return apiJson({ ok: true });
}
