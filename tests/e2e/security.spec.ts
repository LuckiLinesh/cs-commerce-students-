import { test, expect } from "@playwright/test";
import { signIn, EMAIL_A, hasAccounts } from "./helpers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

test.describe("Security controls", () => {
  test("public pages ship strict nonce CSP, security headers and a trace id", async ({ request }) => {
    for (const path of ["/", "/login", "/signup", "/classes/11"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const headers = res.headers();
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
      expect(headers["strict-transport-security"], path).toContain("max-age=");
      expect(headers["permissions-policy"], path).toContain("camera=()");
      expect(headers["x-trace-id"], path).toMatch(UUID);
      expect(headers["x-powered-by"], path).toBeUndefined();
      // Response-header policy: strict script-src, nonce, no wildcard/https:, locked framing.
      const headerCsp = headers["content-security-policy"];
      expect(headerCsp, `${path} must carry a CSP response header`).toBeTruthy();
      expect(headerCsp, path).toContain("frame-ancestors 'none'");
      expect(headerCsp, path).toContain("'strict-dynamic'");
      expect(headerCsp, path).toMatch(/script-src[^;]*'nonce-[^']+'/);
      expect(headerCsp, path).not.toMatch(/script-src[^;]*unsafe-inline/);
      expect(headerCsp, path).not.toMatch(/script-src[^;]*https:/);
      expect(headerCsp, path).not.toMatch(/script-src[^;]*\*/);
      expect(headerCsp, path).toMatch(/style-src 'self' 'unsafe-inline'/);
      const html = await res.text();
      const meta = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
      expect(meta, `${path} must carry the meta CSP`).not.toBeNull();
      const csp = meta![1].replace(/&#x27;|&#39;/g, "'");
      const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
      expect(nonce, path).toBeTruthy();
      expect(csp).toContain("'strict-dynamic'");
      expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
      expect(csp).not.toMatch(/script-src[^;]*https:/);
      const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map(m => m[0]);
      expect(scripts.length).toBeGreaterThan(0);
      for (const tag of scripts) {
        if (tag.includes('type="application/json"') || tag.includes("application/ld+json")) continue;
        expect(tag, `${path}: every script tag needs the nonce`).toContain(`nonce="${nonce}"`);
      }
    }
  });

  test("protected pages are blocked on the server before rendering any HTML", async ({ request }) => {
    for (const path of ["/dashboard", "/dashboard/notes", "/admin"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers()["location"], path).toBe(`/login?next=${encodeURIComponent(path)}`);
      const body = await res.text();
      expect(body).not.toContain("My subjects");
      expect(body).not.toContain("Admin panel");
    }
  });

  test("auth callback uses relative redirects and rejects open-redirect targets", async ({ request }) => {
    for (const path of [
      "/auth/callback",
      "/auth/callback?next=//evil.example.com",
      "/auth/callback?code=bogus-code",
    ]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers()["location"], path).toBe("/login?auth_error=1");
    }
  });

  test("OAuth provider errors land on the Google-specific failure message, never the link-expired copy", async ({ request, page }) => {
    for (const path of [
      "/auth/callback?error=access_denied",
      "/auth/callback?next=/dashboard/notes&error=access_denied&error_code=access_denied&error_description=User+denied+access",
    ]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers()["location"], path).toBe("/login?auth_error=google");
    }
    await page.goto("/login?auth_error=google");
    const notice = page.locator('main p[role="status"]');
    await expect(notice).toHaveText("Google sign-in failed. Please try email instead.");
    await expect(page.getByText(/invalid or has expired/i)).toHaveCount(0);
  });

  test("signed-in callback honours a safe same-origin next path", async ({ page, isMobile }) => {
    test.skip(!hasAccounts || isMobile, "session-based; run once on desktop");
    await signIn(page, EMAIL_A);
    const res = await page.request.get("/auth/callback?next=/dashboard/notes", { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers()["location"]).toBe("/dashboard/notes");
    // An already signed-in visitor with a hostile next target is sent to the safe default, never off-site.
    const evil = await page.request.get("/auth/callback?next=//evil.example.com", { maxRedirects: 0 });
    expect(evil.status()).toBe(307);
    expect(evil.headers()["location"]).toBe("/dashboard");
  });

  test("cross-site state-changing requests are rejected (CSRF guard)", async ({ request }) => {
    const blocked = await request.post("/login", { headers: { Origin: "https://evil.example" }, failOnStatusCode: false });
    expect(blocked.status()).toBe(403);
    const body = await blocked.json();
    expect(body.error).toContain("Cross-site");
    expect(body.traceId).toMatch(UUID);

    const crossSite = await request.post("/login", { headers: { "Sec-Fetch-Site": "cross-site" }, failOnStatusCode: false });
    expect(crossSite.status()).toBe(403);

    const sameOrigin = await request.post("/login", { headers: { Origin: "http://localhost:3100" }, failOnStatusCode: false });
    expect(sameOrigin.status()).not.toBe(403);
  });

  test("robots.txt and sitemap.xml are served and list only real manifest pages", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Disallow: /dashboard");
    expect(robotsText).toContain("Disallow: /admin");
    expect(robotsText).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    for (const slug of ["accountancy", "business-studies", "economics", "english-core", "information-technology"]) {
      expect(xml).toContain(`/classes/11/subjects/${slug}`);
      expect(xml).toContain(`/classes/12/subjects/${slug}`);
    }
    expect(xml).toContain("/classes/11/subjects/entrepreneurship");
    expect(xml).toContain("/classes/11/subjects/informatics-practices");
    // Class 12 Entrepreneurship and Informatics Practices have no chapters, so no page and no sitemap entry.
    expect(xml).not.toContain("/classes/12/subjects/entrepreneurship");
    expect(xml).not.toContain("/classes/12/subjects/informatics-practices");
    for (const gone of ["marketing", "legal-studies", "computer-science", "psychology", "mathematics", "applied-mathematics"]) {
      expect(xml).not.toContain(`/subjects/${gone}`);
    }
    expect(xml).toContain("/classes/11/subjects/accountancy/chapters/introduction-to-accounting");
    expect(xml).toContain("/classes/12/papers");
    expect(xml).toContain("/classes/12/subjects/accountancy/papers");
    expect(xml).toContain("/search");
  });

  test("unknown class, subject, chapter and file URLs return real 404s without stack traces or developer copy", async ({ request }) => {
    for (const path of [
      "/classes/13",
      "/classes/11/subjects/marketing",
      "/classes/12/subjects/not-a-subject",
      "/classes/12/subjects/entrepreneurship",
      "/classes/12/subjects/informatics-practices",
      "/classes/13/subjects/accountancy",
      "/classes/11/subjects/marketing/chapters/preview",
      "/classes/11/subjects/accountancy/chapters/preview",
      "/classes/11/subjects/accountancy/chapters/not-a-chapter",
      "/classes/11/subjects/accountancy/papers",
      "/classes/11/papers",
      "/classes/12/subjects/entrepreneurship/papers",
      "/api/notes/not-a-real-file-id",
    ]) {
      const res = await request.get(path, { failOnStatusCode: false });
      expect(res.status(), path).toBe(404);
      const body = await res.text();
      expect(body).not.toMatch(/at\s+\w+\s+\(.*:\d+:\d+\)/);
      expect(body).not.toContain("NEXT_PUBLIC");
      for (const banned of ["Structure ready", "is already built and waiting", "configurable per school"]) {
        expect(body, `${path} leaks developer copy`).not.toContain(banned);
        expect(body, `${path} leaks developer copy`).not.toMatch(/structure ready/i);
      }
    }
    for (const path of [
      "/classes/11",
      "/classes/12",
      "/classes/11/subjects/accountancy",
      "/classes/11/subjects/accountancy/chapters/introduction-to-accounting",
      "/classes/11/subjects/economics",
      "/classes/11/subjects/informatics-practices",
      "/classes/12/papers",
      "/classes/12/subjects/accountancy/papers",
      "/search",
    ]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const body = await res.text();
      expect(body).not.toMatch(/structure ready|is already built and waiting|configurable per school/i);
    }
  });

  test("legacy app URLs redirect to their dashboard equivalents", async ({ request }) => {
    const expected: Record<string, string> = {
      "/settings": "/dashboard/settings",
      "/profile": "/dashboard/settings",
      "/planner": "/dashboard/planner",
      "/notes": "/dashboard/notes",
      "/bookmarks": "/dashboard/bookmarks",
      "/notifications": "/dashboard/notifications",
    };
    for (const [from, to] of Object.entries(expected)) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(307);
      expect(res.headers()["location"], from).toBe(to);
    }
  });
});
