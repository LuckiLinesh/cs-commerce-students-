/** Cloudflare Turnstile is enabled by setting NEXT_PUBLIC_TURNSTILE_SITE_KEY at build time
 *  and enabling the matching secret in Supabase (see supabase/config.jsonc). Without a key
 *  the widget is not rendered and requests go through unchanged (Supabase rate limits still apply). */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
export const captchaEnabled = Boolean(TURNSTILE_SITE_KEY);
