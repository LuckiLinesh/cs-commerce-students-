import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildCsp, newNonce } from "@/lib/csp";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gpaaftblnwmhhhrawwoa.supabase.co";
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_EDfyjOJQDAExTyPvHwFVSg_9qirjbRm";

function isDashboard(path: string) {
  return path === "/dashboard" || path.startsWith("/dashboard/");
}
function isAdmin(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

export async function middleware(request: NextRequest) {
  // Per-request CSP nonce. Next.js reads the CSP request header and attaches
  // this nonce to the framework's inline scripts (pages render dynamically).
  const nonce = newNonce();
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  // Server-side session validation on every request (and cookie refresh for @supabase/ssr).
  let user: { id: string } | null = null;
  let role: string | null = null;
  try {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON, {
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
    user = data.user ? { id: data.user.id } : null;

    const { pathname, search } = request.nextUrl;
    if ((isDashboard(pathname) || isAdmin(pathname)) && !user) {
      const target = request.nextUrl.clone();
      target.pathname = "/login";
      target.search = `?next=${encodeURIComponent(pathname + search)}`;
      response = NextResponse.redirect(target);
    } else if (isAdmin(pathname) && user) {
      // RBAC check server-side: only profiles with role = 'admin' may reach /admin.
      const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      role = (prof?.role as string | undefined) ?? "student";
      if (role !== "admin") {
        const target = request.nextUrl.clone();
        target.pathname = "/dashboard";
        target.search = "";
        response = NextResponse.redirect(target);
      }
    }
  } catch {
    const { pathname } = request.nextUrl;
    if (isDashboard(pathname) || isAdmin(pathname)) {
      const target = request.nextUrl.clone();
      target.pathname = "/login";
      target.search = "";
      response = NextResponse.redirect(target);
    }
  }

  response.headers.set("content-security-policy", csp);
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("strict-transport-security", "max-age=63072000; includeSubDomains; preload");
  response.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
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
