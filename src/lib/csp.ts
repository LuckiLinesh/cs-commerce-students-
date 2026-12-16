const SUPABASE_HOST = "https://gpaaftblnwmhhhrawwoa.supabase.co";
const SUPABASE_WS = "wss://gpaaftblnwmhhhrawwoa.supabase.co";

/**
 * Strict, nonce-based Content-Security-Policy shared by middleware (response header)
 * and the root layout (<meta> fallback for hosts whose proxy rewrites CSP headers).
 * `meta` omits directives browsers ignore inside <meta> (frame-ancestors, report-uri, sandbox).
 */
export function buildCsp(nonce: string, mode: "header" | "meta" = "header"): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${SUPABASE_HOST} ${SUPABASE_WS}`,
    "media-src 'self' blob: data:",
    "worker-src 'self' blob:",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ];
  if (mode === "header") directives.splice(9, 0, "frame-ancestors 'none'");
  return directives.join("; ");
}

export function newNonce(): string {
  return btoa(crypto.randomUUID());
}
