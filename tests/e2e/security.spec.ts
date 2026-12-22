import { test, expect } from "@playwright/test";
import { signIn, EMAIL_A, hasAccounts } from "./helpers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const decodeHtml = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

const BANNED_COPY = [
  "structure ready",
  "coming soon",
  "configurable per school",
  "template",
  "catalogue",
  "expected",
  "planned",
  "not published yet",
  "in the catalogue",
  "no chapters",
];

test.describe("Security controls", () => {
  test("public pages ship the static host-locked CSP, security headers and a trace id", async ({ request }) => {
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

      const headerCsp = headers["content-security-policy"];
      expect(headerCsp, `${path} must carry a CSP response header`).toBeTruthy();
      expect(headerCsp, path).toContain("frame-ancestors 'none'");
      expect(headerCsp, path).toContain("script-src 'self' 'unsafe-inline'");
      expect(headerCsp, path).not.toContain("strict-dynamic");
      expect(headerCsp, path).not.toContain("nonce-");
      expect(headerCsp, path).not.toMatch(/script-src[^;]*https:/);
      expect(headerCsp, path).not.toMatch(/script-src[^;]*\*/);
      expect(headerCsp, path).toMatch(/style-src 'self' 'unsafe-inline'/);
      expect(headerCsp, path).toContain("object-src 'none'");
      expect(headerCsp, path).toContain("form-action 'self'");

      // The meta fallback is the same policy minus the header-only frame-ancestors directive.
      const html = await res.text();
      const meta = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
      expect(meta, `${path} must carry the meta CSP`).not.toBeNull();
      const csp = decodeHtml(meta![1]);
      expect(csp, path).toBe(headerCsp.replace("; frame-ancestors 'none'", ""));
      expect(csp).toContain("script-src 'self' 'unsafe-inline'");
      expect(csp).not.toContain("frame-ancestors");

      // Pages stay static: scripts are same-origin bundles or inline hydration payloads, with no per-request nonce.
      const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
      expect(scripts.length).toBeGreaterThan(0);
      for (const [, attrs, content] of scripts) {
        if (attrs.includes('type="application/json"') || attrs.includes("application/ld+json")) continue;
        expect(attrs, `${path}: scripts carry no nonce`).not.toContain("nonce=");
        const src = attrs.match(/\bsrc="([^"]+)"/)?.[1];
        if (src) {
          expect(src.startsWith("/_next/") || src.startsWith("/"), `${path}: script src ${src}`).toBe(true);
        } else {
          expect(content.trim(), `${path}: inline script is the Next hydration payload`).toMatch(/^\(?self\.__next_f/);
        }
      }
    }
  });

  test("protected pages are blocked on the server before rendering any HTML", async ({ request }) => {
    for (const path of ["/dashboard", "/dashboard/notes", "/dashboard/planner"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(res.headers()["location"], path).toBe(`/login?next=${encodeURIComponent(path)}`);
      const body = await res.text();
      expect(body).not.toContain("My subjects");
    }
  });

  test("there is no admin side: admin URLs return a real 404", async ({ request }) => {
    for (const path of ["/admin", "/admin/users", "/admin/notes", "/admin/settings"]) {
      const res = await request.get(path, { failOnStatusCode: false });
      expect(res.status(), path).toBe(404);
      const body = await res.text();
      expect(body).not.toContain("Admin panel");
      expect(body).not.toContain("Admin sign in");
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
    await expect(notice).toHaveText("Google sign-in failed. Use email instead.");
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

  test("robots.txt and sitemap.xml are served and list only real manifest pages, with no admin entries", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Disallow: /dashboard");
    expect(robotsText).not.toContain("/admin");
    expect(robotsText).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    for (const slug of ["accountancy", "business-studies", "economics", "english-core", "entrepreneurship", "informatics-practices", "information-technology"]) {
      expect(xml).toContain(`/classes/11/subjects/${slug}`);
    }
    for (const slug of [
      "accountancy",
      "business-studies",
      "introductory-macroeconomics",
      "indian-economic-development",
      "english-core",
      "entrepreneurship",
      "informatics-practices",
      "information-technology",
    ]) {
      expect(xml).toContain(`/classes/12/subjects/${slug}`);
    }
    // The old Class 12 Economics address is redirected, not listed (the Economics papers page is allowed).
    expect(xml).not.toMatch(/\/classes\/12\/subjects\/economics(?!\/papers)/);
    expect(xml).not.toContain("/admin");
    expect(xml).not.toContain("papers/index");
    expect(xml).not.toContain("Index");
    for (const gone of ["marketing", "legal-studies", "computer-science", "psychology", "mathematics", "applied-mathematics"]) {
      expect(xml).not.toContain(`/subjects/${gone}`);
    }
    expect(xml).toContain("/classes/11/subjects/accountancy/chapters/introduction-to-accounting");
    expect(xml).toContain("/classes/12/subjects/introductory-macroeconomics/chapters/introduction-to-macroeconomics");
    expect(xml).toContain("/classes/12/subjects/indian-economic-development/chapters/indian-economy-on-the-eve-of-independence");
    expect(xml).toContain("/classes/12/papers");
    expect(xml).toContain("/classes/12/subjects/accountancy/papers");
    expect(xml).toContain("/search");
  });

  test("unknown class, subject, chapter and file URLs return real 404s without stack traces or developer copy", async ({ request }) => {
    for (const path of [
      "/classes/13",
      "/classes/11/subjects/marketing",
      "/classes/12/subjects/not-a-subject",
      "/classes/12/subjects/marketing",
      "/classes/13/subjects/accountancy",
      "/classes/11/subjects/marketing/chapters/preview",
      "/classes/11/subjects/accountancy/chapters/preview",
      "/classes/11/subjects/accountancy/chapters/not-a-chapter",
      "/classes/12/subjects/informatics-practices/chapters/e-waste-and-health-concerns",
      "/classes/11/subjects/accountancy/papers",
      "/classes/11/papers",
      "/classes/12/subjects/entrepreneurship/papers",
      "/api/notes/not-a-real-file-id",
      "/admin",
      "/admin/users",
    ]) {
      const res = await request.get(path, { failOnStatusCode: false });
      expect(res.status(), path).toBe(404);
      const body = await res.text();
      expect(body).not.toMatch(/at\s+\w+\s+\(.*:\d+:\d+\)/);
      expect(body).not.toContain("NEXT_PUBLIC");
      const visible = body.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
      for (const banned of BANNED_COPY) {
        expect(visible.toLowerCase(), `${path} leaks developer copy: ${banned}`).not.toContain(banned);
      }
    }
    for (const path of [
      "/",
      "/classes/11",
      "/classes/12",
      "/classes/11/subjects/accountancy",
      "/classes/11/subjects/economics",
      "/classes/11/subjects/entrepreneurship",
      "/classes/11/subjects/informatics-practices",
      "/classes/12/subjects/introductory-macroeconomics",
      "/classes/12/subjects/indian-economic-development",
      "/classes/12/subjects/entrepreneurship",
      "/classes/12/subjects/informatics-practices",
      "/classes/11/subjects/accountancy/chapters/introduction-to-accounting",
      "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement",
      "/classes/12/papers",
      "/classes/12/subjects/accountancy/papers",
      "/search",
    ]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const body = await res.text();
      const visible = body.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
      for (const banned of BANNED_COPY) {
        expect(visible.toLowerCase(), `${path} leaks developer copy: ${banned}`).not.toContain(banned);
      }
      expect(body, `${path} mentions an external file host`).not.toMatch(/drive\.google/i);
    }
  });

  test("old Class 12 Economics URLs redirect permanently to the two new book libraries", async ({ request }) => {
    const oldSubject = await request.get("/classes/12/subjects/economics", { maxRedirects: 0 });
    expect(oldSubject.status()).toBe(301);
    expect(oldSubject.headers()["location"]).toBe("/classes/12");

    const cases: Array<[string, string]> = [
      [
        "/classes/12/subjects/economics/chapters/introduction-to-macroeconomics",
        "/classes/12/subjects/introductory-macroeconomics/chapters/introduction-to-macroeconomics",
      ],
      [
        "/classes/12/subjects/economics/chapters/national-income-accounting",
        "/classes/12/subjects/introductory-macroeconomics/chapters/national-income-accounting",
      ],
      [
        "/classes/12/subjects/economics/chapters/indian-economy-on-the-eve-of-independence",
        "/classes/12/subjects/indian-economic-development/chapters/indian-economy-on-the-eve-of-independence",
      ],
      [
        "/classes/12/subjects/economics/chapters/employment-growth-informalisation-and-other-issues",
        "/classes/12/subjects/indian-economic-development/chapters/employment-growth-informalisation-and-other-issues",
      ],
    ];
    for (const [from, to] of cases) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(301);
      expect(res.headers()["location"], from).toBe(to);
      // The new address is a real page.
      expect((await request.get(to)).status(), to).toBe(200);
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
