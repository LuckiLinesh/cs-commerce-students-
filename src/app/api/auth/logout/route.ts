import type { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { apiJson } from "@/lib/api";

/** Revokes the refresh token server-side (global scope) and clears the session cookies. */
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "global" });
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", msg: "auth", event: "logout", traceId: request.headers.get("x-trace-id") }));
  return apiJson({ ok: true });
}
