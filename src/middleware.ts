import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildCsp, newNonce } from "@/lib/csp";
import { can, isAdminPath, isProtectedPath, normaliseRole } from "@/lib/rbac";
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
 *  Origin (or Sec-Fetch-Site as a fallback) against the host that actually served the page.
 *  The app itself only exposes GET routes today; this protects anything added later. */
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
  // Per-request CSP nonce. Next.js reads the CSP request header and attaches
  // this nonce to the framework's inline scripts (pages render dynamically).
  const nonce = newNonce();
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-trace-id", traceId);
  requestHeaders.set("content-security-policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const { pathname, search } = request.nextUrl;
  let userId: string | null = null;

  const skipSession = pathname.startsWith("/api/notes/");
  if (isCrossSiteWrite(request)) {
    response = NextResponse.json({ error: "Cross-site request blocked", traceId }, { status: 403 });
    applyHeaders(response, csp, traceId);
  } else if (skipSession) {
    // Public file downloads need no session. Skipping the auth round-trip keeps
    // downloads fast and keeps the PDF bytes streaming from the file host.
    applyHeaders(response, csp, traceId);
  } else {
    // Server-side session validation on every request (and cookie refresh for @supabase/ssr).
    try {
      const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON, {
        cookieOptions: AUTH_COOKIE_OPTIONS,
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            requestHeaders.set(
              "cookie",
              request.cookies.getAll().map(c => `${c.name}=${c.value}`).join("; "),
            );
            response = NextResponse.next({ request: { headers: requestHeaders } });
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      });
      const { data } = await supabase.auth.getUser();
      const user = data.user ? { id: data.user.id } : null;
      userId = user?.id ?? null;

      if (isProtectedPath(pathname) && !user) {
        const target = request.nextUrl.clone();
        target.pathname = "/login";
        target.search = `?next=${encodeURIComponent(pathname + search)}`;
        response = NextResponse.redirect(target);
      } else if (isAdminPath(pathname) && user) {
        // RBAC is resolved from the database row server-side; the JWT never carries the role.
        const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
        const role = normaliseRole(prof?.role);
        if (!can(role, "admin.access")) {
          const target = request.nextUrl.clone();
          target.pathname = "/dashboard";
          target.search = "";
          response = NextResponse.redirect(target);
        }
      }
    } catch {
      if (isProtectedPath(pathname)) {
        const target = request.nextUrl.clone();
        target.pathname = "/login";
        target.search = "";
        response = NextResponse.redirect(target);
      }
    }
    applyHeaders(response, csp, traceId);
  }

  // Same-origin PDF previews are framed by /classes/... chapter pages. The notes
  // file route may be framed by this site only; every other page stays unframeable.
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
