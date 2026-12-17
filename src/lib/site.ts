import type { NextRequest } from "next/server";

const FALLBACK = "https://cs-commerce-students.embarko.app";

/** Public origin of the running app, derived from proxy headers when present.
 *  Used for auth email redirects so links always point at the public domain. */
export function siteOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (forwardedHost) {
    const proto = request.headers.get("x-forwarded-proto") || (forwardedHost.startsWith("localhost") || forwardedHost.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${forwardedHost}`;
  }
  return request.nextUrl.origin || FALLBACK;
}
