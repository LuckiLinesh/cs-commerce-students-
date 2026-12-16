import { NextRequest, NextResponse } from "next/server";

const SUPABASE_HOST = "https://gpaaftblnwmhhhrawwoa.supabase.co";
const SUPABASE_WS = "wss://gpaaftblnwmhhhrawwoa.supabase.co";

export function middleware(request: NextRequest) {
  // Per-request CSP nonce. Next.js reads the CSP request header and attaches
  // this nonce to the framework's inline scripts.
  const nonce = btoa(crypto.randomUUID());
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${SUPABASE_HOST} ${SUPABASE_WS}`,
    "media-src 'self' blob: data:",
    "worker-src 'self' blob:",
    "frame-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("content-security-policy", csp);
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("strict-transport-security", "max-age=63072000; includeSubDomains; preload");
  return response;
}

export const config = {
  matcher: [
    {
      // Skip static assets, image optimiser, metadata routes and prefetches.
      source: "/((?!_next/static|_next/image|favicon.ico|brand/|icon.svg|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
        { type: "header", key: "x-middleware-prefetch" },
      ],
    },
  ],
};
