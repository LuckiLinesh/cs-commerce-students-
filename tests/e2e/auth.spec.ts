import { test, expect } from "@playwright/test";
import { signIn, EMAIL_A, EMAIL_B, PASSWORD, hasAccounts, deleteTestUserByEmail, expectNoHorizontalOverflow } from "./helpers";

const RECOVERY_CODE = /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

test.describe("Auth flows", () => {
  test("signup shows clear inline validation for each invalid field", async ({ page }) => {
    await page.goto("/signup");
    const submit = page.getByRole("button", { name: "Create account" });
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

  test("login shows clear inline validation before any request is sent", async ({ page }) => {
    await page.goto("/login");
    const submit = page.getByRole("button", { name: "Log in", exact: true });
    const alert = page.locator('main p[role="alert"]');
    await submit.click();
    await expect(alert).toContainText("Please enter your email address");
    await page.locator("#email").fill("not-an-email");
    await submit.click();
    await expect(alert).toContainText("Please enter a valid email address");
    await page.locator("#email").fill("student@example.com");
    await submit.click();
    await expect(alert).toContainText("Please enter your password");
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

  test("signup creates a confirmed account straight away, shows a recovery code and opens onboarding", async ({ page, request, isMobile }) => {
    test.skip(isMobile, "one real signup per run; desktop only keeps the per-IP signup limit low");
    test.skip(!hasAccounts, "service-role cleanup needs the local test env");
    const email = `cs.test.signup.${Date.now()}@example.com`;
    try {
      await page.goto("/signup");
      await page.locator("#name").fill("New Commerce Student");
      await page.locator("#email").fill(email);
      await page.locator("#pw").fill("Commerce-Study-2026!");
      await page.locator("#pw2").fill("Commerce-Study-2026!");
      await page.getByRole("button", { name: "Create account" }).click();

      // No email confirmation screen: the account is confirmed and signed in, and the
      // one-time recovery code is handed over on the next screen.
      await expect(page.getByRole("heading", { name: "Your recovery code" })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId("recovery-code")).toHaveText(RECOVERY_CODE);
      await expect(page.getByRole("heading", { name: "Check your inbox" })).toHaveCount(0);

      const cookies = await page.context().cookies();
      expect(cookies.some((c) => c.name.includes("auth-token") && c.value.length > 0), "signup sets the session cookie").toBe(true);

      await page.getByRole("button", { name: "Continue to setup" }).click();
      await page.waitForURL((url) => new URL(url).pathname === "/onboarding", { timeout: 30_000 });
      await expect(page.getByRole("heading", { name: "Set up your profile" })).toBeVisible({ timeout: 30_000 });
      await page.locator("#goal").selectOption("Board preparation");
      await page.getByRole("button", { name: "Save and open dashboard" }).click();
      await page.waitForURL((url) => new URL(url).pathname === "/dashboard", { timeout: 30_000 });
      await expect(page.getByRole("heading", { name: "My subjects", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: "Class 11" })).toBeVisible();
    } finally {
      await deleteTestUserByEmail(request, email);
    }
  });

  test("login with a wrong password shows a clear error and stays on the login page", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#email").fill("student@example.com");
    await page.locator("#pw").fill("definitely-the-wrong-password");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.locator('main p[role="alert"]')).toContainText("Email or password is incorrect", { timeout: 20_000 });
    await expect(page).toHaveURL(/\/login/);
    await expectNoHorizontalOverflow(page);
  });

  test("logged-out visitors are sent to login from every protected page; there is no admin side", async ({ page }) => {
    for (const path of ["/dashboard", "/dashboard/notes", "/dashboard/planner", "/dashboard/settings"]) {
      await page.goto(path);
      await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === path);
      await expect(page.getByRole("heading", { name: "Log in", exact: true })).toBeVisible();
    }
    for (const path of ["/admin", "/admin/users", "/admin/notes"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
  });

  test.describe("with test accounts", () => {
    test.skip(!hasAccounts, "test accounts not configured");

    test("student logs in to a safe, personal dashboard (cookie session, no tokens in localStorage)", async ({ page }) => {
      await signIn(page, EMAIL_A);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Class 11");
      await expect(page.getByRole("heading", { name: "My subjects" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Accountancy", level: 3 })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Business Studies", level: 3 })).toBeVisible();
      // Unselected subjects never appear in "My subjects".
      const mine = page.getByRole("region", { name: "My subjects" });
      await expect(mine.getByText("Applied Mathematics")).toHaveCount(0);
      await expect(mine.getByText("Entrepreneurship")).toHaveCount(0);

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

    test("second student sees only their own class and subjects", async ({ page }) => {
      await signIn(page, EMAIL_B);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Class 12");
      const mine = page.getByRole("region", { name: "My subjects" });
      await expect(mine.getByRole("heading", { name: "Introductory Macroeconomics", level: 3 })).toBeVisible();
      await expect(mine.getByRole("heading", { name: "English Core", level: 3 })).toBeVisible();
      await expect(mine.getByRole("heading", { name: "Accountancy", level: 3 })).toHaveCount(0);
      await expectNoHorizontalOverflow(page);
    });

    test("signed-in students get a real 404 on every admin URL", async ({ page }) => {
      await signIn(page, EMAIL_A);
      for (const path of ["/admin", "/admin/users"]) {
        const res = await page.goto(path);
        expect(res?.status(), path).toBe(404);
        await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`${path}$`));
      }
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
      await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.get("next") === "/dashboard");
      expect(PASSWORD.length).toBeGreaterThan(0);
    });

    test("signed-in student can create a new recovery code in Settings", async ({ page, isMobile }) => {
      test.skip(isMobile || process.env.E2E_RECOVERY !== "1", "run explicitly with E2E_RECOVERY=1 on desktop (quota 5 per user per hour)");
      await signIn(page, EMAIL_B);
      await page.goto("/dashboard/settings");
      await expect(page.getByRole("heading", { name: "Recovery code" })).toBeVisible();
      await page.getByRole("button", { name: /Create a recovery code|Create another recovery code/ }).click();
      await expect(page.getByTestId("recovery-code")).toHaveText(RECOVERY_CODE, { timeout: 20_000 });
    });
  });
});
