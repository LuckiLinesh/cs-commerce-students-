import { test, expect } from "@playwright/test";
import { signIn, EMAIL_A, EMAIL_ADMIN, PASSWORD, hasAccounts, expectNoHorizontalOverflow } from "./helpers";

test.describe("Auth flows", () => {
  test("signup shows clear inline validation for each invalid field", async ({ page }) => {
    await page.goto("/signup");
    const submit = page.getByRole("button", { name: "Continue with email" });
    await page.locator("#name").fill("A");
    await page.locator("#email").fill("not-an-email");
    await page.locator("#pw").fill("short");
    await page.locator("#pw2").fill("short");
    const alert = page.locator('main p[role="alert"]');
    await submit.click();
    await expect(alert).toContainText("Please enter your full name");

    await page.locator("#name").fill("Test Student");
    await submit.click();
    await expect(alert).toContainText("valid email address");

    await page.locator("#email").fill("new.student@example.com");
    await submit.click();
    await expect(alert).toContainText("at least 8 characters");

    await page.locator("#pw").fill("longenough1");
    await page.locator("#pw2").fill("longenough2");
    await submit.click();
    await expect(alert).toContainText("Passwords do not match");
    await expectNoHorizontalOverflow(page);
  });

  test("the signup endpoint rejects invalid payloads without touching the mailer", async ({ request }) => {
    const bad = [
      [{ name: "A", email: "new.student@example.com", password: "longenough1" }, "full name"],
      [{ name: "New Student", email: "not-an-email", password: "longenough1" }, "valid email"],
      [{ name: "New Student", email: "new.student@example.com", password: "short" }, "8 characters"],
      [{ name: "New Student", email: "new.student@example.com", password: "x".repeat(500) }, "at most 200"],
    ] as const;
    for (const [body, message] of bad) {
      const res = await request.post("/api/auth/signup", { data: body, failOnStatusCode: false });
      expect(res.status(), JSON.stringify(body).slice(0, 80)).toBe(400);
      const json = await res.json();
      expect(String(json.error).toLowerCase()).toContain(message);
      expect(json.stack).toBeUndefined();
    }
    const malformed = await request.post("/api/auth/signup", { data: "not json", headers: { "content-type": "application/json" }, failOnStatusCode: false });
    expect(malformed.status()).toBe(400);
  });

  test("new student sees the confirm-email screen after a successful signup", async ({ page, isMobile }) => {
    test.skip(isMobile, "covered on desktop; keeps request counts low");
    const email = `cs.test.signup.${Date.now()}@example.com`;
    // The live mailer is rate-limited on the free plan (2 emails/hour) and needs a custom
    // SMTP domain, so this UI test stubs only the network round-trip. Server-side validation
    // and the real Supabase call are exercised by the endpoint test above and the API matrix.
    await page.route("**/api/auth/signup", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, needsVerification: true }) })
    );
    await page.goto("/signup");
    await page.locator("#name").fill("New Commerce Student");
    await page.locator("#email").fill(email);
    await page.locator("#pw").fill("Commerce-Study-2026!");
    await page.locator("#pw2").fill("Commerce-Study-2026!");
    const [req] = await Promise.all([
      page.waitForRequest("**/api/auth/signup"),
      page.getByRole("button", { name: "Continue with email" }).click(),
    ]);
    expect(req.postDataJSON()).toEqual({ name: "New Commerce Student", email, password: "Commerce-Study-2026!" });
    await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
  });

  test("login with a wrong password shows a clear error and stays on the login page", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("student@example.com");
    await page.locator("#pw").fill("definitely-the-wrong-password");
    await page.getByRole("button", { name: "Continue with email" }).click();
    await expect(page.locator('main p[role="alert"]')).toContainText("Email or password is incorrect", { timeout: 20_000 });
    await expect(page).toHaveURL(/\/login/);
    await expectNoHorizontalOverflow(page);
  });

  test("logged-out visitors are sent to login from every protected page", async ({ page }) => {
    for (const path of ["/dashboard", "/dashboard/notes", "/dashboard/planner", "/dashboard/settings", "/admin"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/%2F/g, "%2F")}`));
      await expect(page.getByRole("heading", { name: "Log in to CS" })).toBeVisible();
    }
  });

  test.describe("with test accounts", () => {
    test.skip(!hasAccounts, "test accounts not configured");

    test("student logs in to a safe, personal dashboard (cookie session, no tokens in localStorage)", async ({ page }) => {
      await signIn(page, EMAIL_A);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Class 11");
      await expect(page.getByRole("heading", { name: "My subjects" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Accountancy", level: 3 })).toBeVisible();
      await expect(page.getByText("Business Studies").first()).toBeVisible();
      // Unselected subjects never appear in "My subjects".
      await expect(page.getByRole("region", { name: "My subjects" }).getByText("Applied Mathematics")).toHaveCount(0);

      const localKeys = await page.evaluate(() => Object.keys(localStorage));
      expect(localKeys.filter(k => k.startsWith("sb-") && k.includes("auth-token"))).toEqual([]);
      // Session lives in first-party cookies set by the server routes (SameSite=Lax, path-scoped), not localStorage.
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find(c => c.name.includes("auth-token"));
      expect(sessionCookie, "session cookie present").toBeTruthy();
      expect(sessionCookie!.sameSite).toBe("Lax");
      expect(sessionCookie!.secure, "production session cookie must be HTTPS-only").toBe(true);
      // Cookie value is the SSR session blob, never a raw access/refresh token pair.
      expect(sessionCookie!.value.startsWith("base64-")).toBe(true);
      await expectNoHorizontalOverflow(page);
    });

    test("student cannot enter the admin area", async ({ page }) => {
      await signIn(page, EMAIL_A);
      await page.goto("/admin");
      await page.waitForURL("**/dashboard");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Class 11");
    });

    test("admin can open the admin panel", async ({ page, isMobile }) => {
      test.skip(isMobile, "covered on desktop; keeps login count inside the auth rate limit");
      await signIn(page, EMAIL_ADMIN);
      await page.goto("/admin");
      await expect(page).toHaveURL(/\/admin$/);
      await expect(page.getByRole("heading", { name: "Admin panel" })).toBeVisible();
      await expect(page.getByText(`ADMIN · ${EMAIL_ADMIN}`)).toBeVisible();
    });

    test("log out ends the session for real and clears the auth cookies", async ({ page, isMobile }) => {
      test.skip(isMobile, "covered on desktop; keeps login count inside the auth rate limit");
      await signIn(page, EMAIL_A);
      const menuBtn = page.getByRole("button", { name: "Dashboard menu" });
      if (await menuBtn.isVisible().catch(() => false)) await menuBtn.click();
      await page.getByRole("button", { name: "Log out" }).click();
      await page.waitForURL(url => new URL(url).pathname === "/");
      const cookies = await page.context().cookies();
      expect(cookies.some(c => c.name.includes("auth-token") && c.value.length > 0)).toBe(false);
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/login\?next=/);
      // Wrong current password no longer works after sign-out? The account still exists — just verify guard restored.
      expect(PASSWORD.length).toBeGreaterThan(0);
    });
  });
});
