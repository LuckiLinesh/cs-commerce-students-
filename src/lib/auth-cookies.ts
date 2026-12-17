import type { CookieOptions } from "@supabase/ssr";

/** Shared options for the Supabase session cookies. Production cookies are only sent over
 *  HTTPS (Mark Secure), SameSite=Lax stops cross-site POSTs carrying them (CSRF defence)
 *  and HttpOnly stays off because the browser Supabase client reads its own session cookie
 *  through document.cookie — tokens still never touch localStorage. */
export const AUTH_COOKIE_OPTIONS: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
};
