import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildCsp } from "@/lib/csp";
import { isProtectedPath } from "@/lib/rbac";
import { AUTH_COOKIE_OPTIONS } from "@/lib/auth-cookies";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gpaaftblnwmhhhrawwoa.supabase.co";
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_EDfyjOJQDAExTyPvHwFVSg_9qirjbRm";

const SECURITY_HEADERS: Record<string, string> = {
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** CSRF / cross-origin guard for state-changing requests. Compares the browser-supplied
 *  Origin (or Sec-Fetch-Site as a fallback) against the host that actually served the page. */
function isCrossSiteWrite(request: NextRequest): boolean {
  if (SAFE_METHODS.has(request.method)) return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || request.nextUrl.host;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

function applyHeaders(response: NextResponse, csp: string, traceId: string) {
  response.headers.set("content-security-policy", csp);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) response.headers.set(k, v);
  response.headers.set("x-trace-id", traceId);
  return response;
}

export async function middleware(request: NextRequest) {
  const startedAt = Date.now();
  const traceId = crypto.randomUUID();
  const csp = buildCsp();
  const { pathname, search } = request.nextUrl;
  let userId: string | null = null;
  let response: NextResponse;

  if (isCrossSiteWrite(request)) {
    response = NextResponse.json({ error: "Cross-site request blocked", traceId }, { status: 403 });
  } else if (isProtectedPath(pathname)) {
    // Only account pages need a server-checked session. Public notes pages stay
    // static and make no auth round-trip.
    const requestHeaders = new Headers(request.headers);
    response = NextResponse.next({ request: { headers: requestHeaders } });
    try {
      const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON, {
        cookieOptions: AUTH_COOKIE_OPTIONS,
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            requestHeaders.set("cookie", request.cookies.getAll().map((c) => `${c.name}=${c.value}`).join("; "));
            response = NextResponse.next({ request: { headers: requestHeaders } });
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      });
      const { data } = await supabase.auth.getUser();
      userId = data.user?.id ?? null;
      if (!data.user) {
        const target = request.nextUrl.clone();
        target.pathname = "/login";
        target.search = `?next=${encodeURIComponent(pathname + search)}`;
        response = NextResponse.redirect(target);
      }
    } catch {
      const target = request.nextUrl.clone();
      target.pathname = "/login";
      target.search = "";
      response = NextResponse.redirect(target);
    }
  } else {
    response = NextResponse.next();
  }

  applyHeaders(response, csp, traceId);

  // Saved downloads stay unframeable; PDFs opened in a new tab may be shown by a
  // same-origin viewer only.
  if (pathname.startsWith("/api/notes/")) {
    const inline = request.nextUrl.searchParams.get("inline") === "1";
    response.headers.set("x-frame-options", inline ? "SAMEORIGIN" : "DENY");
    response.headers.set(
      "content-security-policy",
      csp.replace("frame-ancestors 'none'", inline ? "frame-ancestors 'self'" : "frame-ancestors 'none'"),
    );
  }

  // One structured JSON log line per request: identifier only, never cookies, tokens or query strings.
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      level: response.status >= 500 ? "error" : response.status >= 400 ? "warn" : "info",
      msg: "request",
      traceId,
      method: request.method,
      path: pathname,
      status: response.status,
      durationMs: Date.now() - startedAt,
      userId,
    }),
  );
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