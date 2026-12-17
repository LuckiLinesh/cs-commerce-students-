import { describe, it, expect, afterEach } from "vitest";
import { buildCsp, newNonce } from "@/lib/csp";
import { safeNext } from "@/lib/redirect";

describe("Content-Security-Policy builder", () => {
  const original = { ...process.env };
  afterEach(() => { process.env = { ...original }; });

  it("uses a per-request nonce with strict-dynamic and no unsafe-inline scripts or wildcard hosts", () => {
    const nonce = newNonce();
    const header = buildCsp(nonce, "header");
    expect(header).toContain(`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`);
    const scriptSrc = header.split(";").map(s => s.trim()).find(s => s.startsWith("script-src"))!;
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(scriptSrc).not.toContain("https:");
    expect(header).not.toMatch(/connect-src[^;]*\*/);
    expect(header).toContain("frame-ancestors 'none'");
    expect(header).toContain("object-src 'none'");
    expect(header).toContain("base-uri 'self'");
    expect(header).toContain("form-action 'self'");
  });

  it("omits directives that browsers ignore inside a meta tag", () => {
    const meta = buildCsp(newNonce(), "meta");
    expect(meta).not.toContain("frame-ancestors");
    expect(meta).toContain("upgrade-insecure-requests");
  });

  it("generates a fresh nonce each time", () => {
    expect(newNonce()).not.toBe(newNonce());
  });

  it("only opens frame-src to Cloudflare when Turnstile is configured", () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    expect(buildCsp("n")).toContain("frame-src 'self';");
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "site-key";
    expect(buildCsp("n")).toContain("frame-src 'self' https://challenges.cloudflare.com");
  });

  it("only allows the Sentry ingest origin when a DSN is configured", () => {
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    expect(buildCsp("n")).not.toContain("sentry");
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://abc@o123.ingest.sentry.io/456";
    const csp = buildCsp("n");
    expect(csp).toContain("https://o123.ingest.sentry.io");
    expect(csp).not.toContain("ingest.sentry.io/456");
  });
});

describe("post-auth redirect sanitizer", () => {
  it("keeps same-origin absolute paths", () => {
    expect(safeNext("/dashboard")).toBe("/dashboard");
    expect(safeNext("/dashboard/notes?tab=1")).toBe("/dashboard/notes?tab=1");
    expect(safeNext("/reset-password")).toBe("/reset-password");
  });
  it("rejects open-redirect payloads", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "evil", "", null, undefined, "/ok\r\nSet-Cookie: a=b"]) {
      expect(safeNext(bad)).toBe("/dashboard");
    }
  });
  it("supports a custom fallback", () => {
    expect(safeNext(null, "/onboarding")).toBe("/onboarding");
  });
});
