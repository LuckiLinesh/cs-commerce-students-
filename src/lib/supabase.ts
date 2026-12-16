import { createClient } from "@supabase/supabase-js";
/** Browser Supabase client. Uses only the publishable anon key — real security is Postgres RLS.
 *  Auth uses the PKCE flow so tokens are exchanged from a one-time code, never carried in a URL fragment. */
// Env vars win locally (.env.local); the fallbacks are this project's PUBLIC url + publishable key,
// baked in so hosted builds (Embarko) connect without build-time env access. Publishable keys are safe to expose — RLS is the security boundary. Never put the secret/service_role key here.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gpaaftblnwmhhhrawwoa.supabase.co";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_EDfyjOJQDAExTyPvHwFVSg_9qirjbRm";
export const isSupabaseConfigured = Boolean(url && anon);
export const supabase = isSupabaseConfigured ? createClient(url, anon, { auth: { flowType: "pkce" } }) : null;
