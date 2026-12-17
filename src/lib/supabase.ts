import { createBrowserClient } from "@supabase/ssr";
import { AUTH_COOKIE_OPTIONS } from "./auth-cookies";
/** Browser Supabase client. Uses only the publishable anon key — real security is Postgres RLS.
 *  Sessions live in cookies managed by @supabase/ssr (never localStorage) and auth uses the PKCE flow. */
// Env vars win locally (.env.local); the fallbacks are this project's PUBLIC url + publishable key,
// baked in so hosted builds (Embarko) connect without build-time env access. Publishable keys are safe to expose — RLS is the security boundary. Never put the secret/service_role key here.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gpaaftblnwmhhhrawwoa.supabase.co";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_EDfyjOJQDAExTyPvHwFVSg_9qirjbRm";
export const isSupabaseConfigured = Boolean(url && anon);
export const supabase = isSupabaseConfigured ? createBrowserClient(url, anon, { cookieOptions: AUTH_COOKIE_OPTIONS }) : null;
