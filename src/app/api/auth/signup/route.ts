import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { siteOrigin } from "@/lib/site";
import { apiJson, isEmail, logAuthEvent, readString } from "@/lib/api";

/** Server-side account creation. Confirmation emails point back at the public origin
 *  and land on the server callback, which sets the session cookies. */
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
  const captchaToken = readString(body.captchaToken, 4096) ?? undefined;
  if (!name || name.length < 2) return apiJson({ error: "Please enter your full name" }, 400);
  if (!email || !isEmail(email)) return apiJson({ error: "Please enter a valid email address" }, 400);
  if (!password || password.length < 8) return apiJson({ error: "Password must be at least 8 characters" }, 400);
  if (password.length > 200) return apiJson({ error: "Password must be at most 200 characters" }, 400);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${siteOrigin(request)}/auth/callback?next=/onboarding`,
      ...(captchaToken ? { captchaToken } : {}),
    },
  });
  if (error) {
    logAuthEvent({ event: "signup_failed", traceId: request.headers.get("x-trace-id"), reason: error.code || error.status });
    return apiJson({ error: error.message }, 400);
  }
  return apiJson({ ok: true, needsVerification: !data.session });
}
