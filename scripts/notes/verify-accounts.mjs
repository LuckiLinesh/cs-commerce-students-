// Deployed-site proof for student accounts (brief Part 9, checklist lines 27-31).
// Run: node --env-file=.env.test.local scripts/notes/verify-accounts.mjs
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (local, git-ignored) only for
// looking up and deleting throwaway proof accounts and clearing rate-limit rows.
// Output: data/notes-accounts-proof.json, data/notes-accounts-proof.md
// No password, recovery code, key or token is written to the output.

import { execSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { chromium, request as pwRequest, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DATA_DIR } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const SUPA = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPA || !KEY) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with node --env-file=.env.test.local");
  process.exit(1);
}

const startedAt = new Date();
const stamp = Date.now();
const PASSWORD = "Proof-Pass-2026!";
const PASSWORD2 = "Proof-Pass-2026-New!";
const CODE_RE = /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const maskCode = (c) => (typeof c === "string" && CODE_RE.test(c) ? "XXXX-XXXX-XXXX (pattern matched)" : "(none)");
const mainEmail = `cs.proof.main.${stamp}@example.com`;
const limitEmails = [1, 2, 3, 4, 5, 6, 7].map((i) => `cs.proof.limit.${stamp}.${i}@example.com`);
const createdEmails = [mainEmail, ...limitEmails];

const sbHeaders = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
async function sbRest(path, init = {}) {
  const res = await fetch(`${SUPA}/rest/v1/${path}`, {
    ...init,
    headers: { ...sbHeaders, Prefer: init.prefer || "return=representation", ...(init.headers || {}) },
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: res.status, body };
}
async function listUsers() {
  const all = [];
  for (let page = 1; ; page += 1) {
    const res = await fetch(`${SUPA}/auth/v1/admin/users?page=${page}&per_page=1000`, { headers: sbHeaders });
    if (!res.ok) throw new Error(`admin list users ${res.status}`);
    const data = await res.json();
    const users = data.users || [];
    all.push(...users);
    if (users.length < 1000) break;
  }
  return all;
}
async function findUser(email) {
  return (await listUsers()).find((u) => (u.email || "").toLowerCase() === email.toLowerCase()) || null;
}
async function deleteUser(id) {
  if (!id) return false;
  const res = await fetch(`${SUPA}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: sbHeaders });
  return res.ok;
}
async function clearRateLimit(action, key) {
  if (!key) return;
  await sbRest(`auth_rate_limits?action=eq.${encodeURIComponent(action)}&key=eq.${encodeURIComponent(key)}`, { method: "DELETE", prefer: "return=minimal" });
}
async function rateRow(action, key) {
  const r = await sbRest(`auth_rate_limits?action=eq.${encodeURIComponent(action)}&key=eq.${encodeURIComponent(key)}&select=*`);
  return Array.isArray(r.body) ? r.body[0] || null : null;
}

const out = {
  site: SITE,
  generatedAt: new Date().toUTCString(),
  signup: {},
  passwordStorage: {},
  reset: {},
  emailReset: {},
  rateLimits: {},
  admin: {},
  signedOut: {},
  axe: [],
  logs: {},
  cleanup: {},
};
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); if (!ok) console.log("CHECK FAIL", name, detail); };

const browser = await chromium.launch({ headless: true });
const desktop = { viewport: { width: 1440, height: 900 } };
let ipKey = null;

async function axe(page, label) {
  await page.waitForTimeout(400);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const critical = r.violations.filter((v) => v.impact === "critical").reduce((n, v) => n + v.nodes.length, 0);
  const serious = r.violations.filter((v) => v.impact === "serious").reduce((n, v) => n + v.nodes.length, 0);
  out.axe.push({ label, critical, serious, violations: r.violations.map((v) => `${v.id} [${v.impact}] (${v.nodes.length})`) });
  return { critical, serious };
}

try {
  /* ---------- live schema columns (PostgREST OpenAPI) ---------- */
  {
    const res = await fetch(`${SUPA}/rest/v1/`, { headers: { ...sbHeaders, Accept: "application/openapi+json" } });
    const spec = await res.json().catch(() => ({}));
    const defs = spec.definitions || spec.components?.schemas || {};
    const cols = (t) => Object.keys(defs[t]?.properties || {});
    const profiles = cols("profiles");
    const recovery = cols("recovery_codes");
    const limits = cols("auth_rate_limits");
    out.passwordStorage.liveColumns = { profiles, recovery_codes: recovery, auth_rate_limits: limits };
    check("profiles table has no password column (live schema)", profiles.length > 0 && !profiles.some((c) => /password|secret|hash/i.test(c)), profiles.join(","));
    check("recovery_codes stores code_hash only", recovery.includes("code_hash") && !recovery.some((c) => /^code$|plain|password/i.test(c)), recovery.join(","));
  }

  /* ---------- 1. Signup: immediate confirmed account, recovery code, dashboard ---------- */
  const ctx = await browser.newContext(desktop);
  const page = await ctx.newPage();
  await page.goto(SITE + "/signup", { waitUntil: "networkidle" });
  await page.locator("#name").fill("Proof Student");
  await page.locator("#email").fill(mainEmail);
  await page.locator("#pw").fill(PASSWORD);
  await page.locator("#pw2").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Your recovery code" })).toBeVisible({ timeout: 30_000 });
  const firstCode = (await page.getByTestId("recovery-code").innerText()).trim();
  const confirmHeadingCount = await page.getByRole("heading", { name: /Check your inbox|Confirm|Verify/i }).count();
  const cookiesAfterSignup = await ctx.cookies();
  const sessionCookie = cookiesAfterSignup.find((c) => c.name.includes("auth-token") && c.value.length > 0);
  const mainUser = await findUser(mainEmail);
  out.signup = {
    email: mainEmail,
    firstScreenHeading: "Your recovery code",
    recoveryCodePatternOk: CODE_RE.test(firstCode),
    recoveryCodeShown: maskCode(firstCode),
    emailConfirmationScreen: confirmHeadingCount,
    sessionCookieSet: !!sessionCookie,
    sessionCookie: sessionCookie ? { sameSite: sessionCookie.sameSite, secure: sessionCookie.secure, httpOnly: sessionCookie.httpOnly, valuePrefixBase64: sessionCookie.value.startsWith("base64-") } : null,
    emailConfirmedAt: mainUser?.email_confirmed_at || null,
    confirmedImmediately: Boolean(mainUser?.email_confirmed_at),
  };
  check("signup sets a session without any email confirmation step", confirmHeadingCount === 0 && !!sessionCookie && Boolean(mainUser?.email_confirmed_at), `confirmScreen=${confirmHeadingCount} cookie=${!!sessionCookie} confirmed=${mainUser?.email_confirmed_at}`);
  check("signup shows a one-time recovery code", CODE_RE.test(firstCode), maskCode(firstCode));

  // Live tables for this new user: profile row, recovery hash only.
  if (mainUser) {
    const prof = await sbRest(`profiles?id=eq.${mainUser.id}&select=*`);
    const rec = await sbRest(`recovery_codes?email=eq.${encodeURIComponent(mainEmail)}&select=*`);
    const recRow = Array.isArray(rec.body) ? rec.body[0] : null;
    out.passwordStorage.profileRowKeys = Object.keys(prof.body?.[0] || {});
    out.passwordStorage.recoveryRowKeys = Object.keys(recRow || {});
    out.passwordStorage.codeHash = recRow ? { length: recRow.code_hash.length, hex: /^[0-9a-f]{64}$/.test(recRow.code_hash), prefix: recRow.code_hash.slice(0, 8) + "..." } : null;
    out.passwordStorage.plainRecoveryCodeInRow = recRow ? JSON.stringify(recRow).includes(firstCode) : null;
    check("profile row has no password field", (prof.body?.[0] ? !Object.keys(prof.body[0]).some((k) => /password/i.test(k)) : false), out.passwordStorage.profileRowKeys.join(","));
    check("recovery_codes stores only a SHA-256 hash, not the code", !!recRow && /^[0-9a-f]{64}$/.test(recRow.code_hash) && !JSON.stringify(recRow).includes(firstCode), recRow ? recRow.code_hash.slice(0, 12) + "..." : "missing");
  }

  await page.getByRole("button", { name: "Continue to setup" }).click();
  await page.waitForURL((u) => new URL(u).pathname === "/onboarding", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Set up your profile" })).toBeVisible({ timeout: 20_000 });
  await page.locator("#goal").selectOption("Board preparation");
  await page.getByRole("button", { name: "Save and open dashboard" }).click();
  await page.waitForURL((u) => new URL(u).pathname === "/dashboard", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "My subjects", exact: true })).toBeVisible({ timeout: 20_000 });
  const dashH1 = (await page.locator("h1").first().innerText()).trim();
  const localKeys = await page.evaluate(() => Object.keys(localStorage));
  out.signup.dashboard = { h1: dashH1, mySubjects: true, localStorageAuthKeys: localKeys.filter((k) => k.startsWith("sb-") && k.includes("auth-token")) };
  check("new student lands in the dashboard straight after signup", /Class 11/.test(dashH1), dashH1);

  // Signed-in pages keep working and pass axe.
  const signedInPages = [
    ["/dashboard", "Class 11", "Dashboard"],
    ["/dashboard/planner", "Study planner", "Planner"],
    ["/dashboard/bookmarks", "Bookmarks", "Bookmarks"],
    ["/dashboard/notes", "My notes", "Notes"],
    ["/dashboard/settings", "Settings and profile", "Settings"],
  ];
  out.signup.pages = [];
  for (const [path, heading, label] of signedInPages) {
    const res = await page.goto(SITE + path, { waitUntil: "networkidle" });
    const h1 = (await page.locator("h1").first().innerText()).trim();
    const ok = res?.status() === 200 && new RegExp(heading, "i").test(h1);
    const ax = await axe(page, `signed-in ${label} (${path})`);
    out.signup.pages.push({ path, status: res?.status(), heading: h1, ok, axe: ax, url: page.url().replace(SITE, "") });
    check(`signed-in ${path} works`, ok, `status=${res?.status()} h1=${h1}`);
  }

  // Signed-out protected pages redirect and show nothing of the dashboard.
  {
    const anon = await pwRequest.newContext();
    out.signedOut.redirects = [];
    for (const path of ["/dashboard", "/dashboard/planner", "/dashboard/bookmarks", "/dashboard/notes", "/dashboard/settings"]) {
      const res = await anon.get(SITE + path, { maxRedirects: 0 });
      const loc = res.headers()["location"] || "";
      const ok = (res.status() === 307 || res.status() === 302 || res.status() === 303) && loc.includes(`/login?next=${encodeURIComponent(path)}`);
      out.signedOut.redirects.push({ path, status: res.status(), location: loc, ok });
      check(`signed-out ${path} redirects to login`, ok, `${res.status()} ${loc}`);
    }
    await anon.dispose();
  }

  /* ---------- 2. Reset password with the recovery code (student path, /reset-password) ---------- */
  await ctx.close();
  {
    const resetCtx = await browser.newContext(desktop);
    const rp = await resetCtx.newPage();
    // Wrong password first: plain message.
    const wrongCtx = await browser.newContext(desktop);
    const wp = await wrongCtx.newPage();
    await clearRateLimit("login", mainEmail);
    await wp.goto(SITE + "/login", { waitUntil: "networkidle" });
    await wp.locator("#email").fill(mainEmail);
    await wp.locator("#pw").fill("definitely-not-the-password");
    await wp.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(wp.locator('main p[role="alert"]')).toContainText("Email or password is incorrect", { timeout: 20_000 });
    out.reset.wrongPassword = {
      alert: (await wp.locator('main p[role="alert"]').innerText()).trim(),
      stayedOnLogin: new URL(wp.url()).pathname === "/login",
    };
    check("wrong password says so plainly", /Email or password is incorrect/.test(out.reset.wrongPassword.alert) && out.reset.wrongPassword.stayedOnLogin, out.reset.wrongPassword.alert);
    await wrongCtx.close();

    // Recovery-code reset on /reset-password.
    await rp.goto(SITE + "/reset-password", { waitUntil: "networkidle" });
    await expect(rp.getByRole("heading", { name: "Reset with a recovery code" })).toBeVisible({ timeout: 20_000 });
    await rp.locator("#email").fill(mainEmail);
    await rp.locator("#code").fill(firstCode);
    await rp.locator("#pw").fill(PASSWORD2);
    await rp.locator("#pw2").fill(PASSWORD2);
    await rp.getByRole("button", { name: "Update password" }).click();
    await expect(rp.getByRole("heading", { name: "Password updated" })).toBeVisible({ timeout: 30_000 });
    const newCode = (await rp.getByTestId("recovery-code").innerText()).trim();
    out.reset.recovery = {
      heading: "Password updated",
      codeRotated: CODE_RE.test(newCode) && newCode !== firstCode,
      newCodeShown: CODE_RE.test(newCode) ? "XXXX-XXXX-XXXX (pattern matched)" : "(none)",
    };
    check("recovery-code reset updates the password and rotates the code", out.reset.recovery.codeRotated, JSON.stringify(out.reset.recovery));
    await resetCtx.close();

    // Old code no longer works.
    const oldCodeRes = await fetch(SITE + "/api/auth/recover", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: mainEmail, code: firstCode, password: "Another-Pass-2026!" }),
    });
    const oldCodeBody = await oldCodeRes.json().catch(() => ({}));
    out.reset.oldCode = { status: oldCodeRes.status, body: oldCodeBody };
    check("used recovery code stops working", oldCodeRes.status === 401 && /not correct/.test(String(oldCodeBody.error || "")), JSON.stringify(out.reset.oldCode));

    // Old password fails, new password logs in.
    const oldPwCtx = await browser.newContext(desktop);
    const op = await oldPwCtx.newPage();
    await clearRateLimit("login", mainEmail);
    await op.goto(SITE + "/login", { waitUntil: "networkidle" });
    await op.locator("#email").fill(mainEmail);
    await op.locator("#pw").fill(PASSWORD);
    await op.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(op.locator('main p[role="alert"]')).toContainText("Email or password is incorrect", { timeout: 20_000 });
    out.reset.oldPassword = { alert: (await op.locator('main p[role="alert"]').innerText()).trim(), stayedOnLogin: new URL(op.url()).pathname === "/login" };
    await oldPwCtx.close();

    const loginCtx = await browser.newContext(desktop);
    const lp = await loginCtx.newPage();
    await clearRateLimit("login", mainEmail);
    await lp.goto(SITE + "/login", { waitUntil: "networkidle" });
    await lp.locator("#email").fill(mainEmail);
    await lp.locator("#pw").fill(PASSWORD2);
    await lp.getByRole("button", { name: "Log in", exact: true }).click();
    await lp.waitForURL((u) => new URL(u).pathname === "/dashboard", { timeout: 30_000 });
    await expect(lp.getByRole("heading", { name: "My subjects", exact: true })).toBeVisible({ timeout: 20_000 });
    out.reset.newPasswordLogin = { landedOn: "/dashboard", h1: (await lp.locator("h1").first().innerText()).trim() };
    check("new password logs in and opens the dashboard", /Class 11/.test(out.reset.newPasswordLogin.h1), JSON.stringify(out.reset.newPasswordLogin));

    /* ---------- 3. Login rate limit: 10 per account per 15 minutes ---------- */
    await clearRateLimit("login", mainEmail);
    const statuses = [];
    for (let i = 1; i <= 10; i += 1) {
      const res = await fetch(SITE + "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: mainEmail, password: "wrong-password-for-limit" }),
      });
      const body = await res.json().catch(() => ({}));
      statuses.push({ attempt: i, status: res.status, error: body.error });
    }
    // 11th attempt from the login form: plain message shown to the student.
    const limitCtx = await browser.newContext(desktop);
    const lmp = await limitCtx.newPage();
    await lmp.goto(SITE + "/login", { waitUntil: "networkidle" });
    await lmp.locator("#email").fill(mainEmail);
    await lmp.locator("#pw").fill("wrong-password-for-limit");
    await lmp.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(lmp.locator('main p[role="alert"]')).toContainText("Too many login attempts for this account.", { timeout: 20_000 });
    const loginAlert = (await lmp.locator('main p[role="alert"]').innerText()).trim();
    await limitCtx.close();
    // 12th attempt raw response with headers.
    const res12 = await fetch(SITE + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: mainEmail, password: "wrong-password-for-limit" }),
    });
    const body12 = await res12.json().catch(() => ({}));
    const loginRow = await rateRow("login", mainEmail.toLowerCase());
    out.rateLimits.login = {
      limit: "10 attempts per account per 15 minutes",
      first10: statuses,
      eleventhUiAlert: loginAlert,
      twelfth: { status: res12.status, retryAfter: res12.headers.get("retry-after"), body: body12 },
      counterRow: loginRow ? { action: loginRow.action, count: loginRow.count } : null,
    };
    check("login limit: first 10 attempts are 401", statuses.every((s) => s.status === 401 && /Email or password is incorrect/.test(s.error)), statuses.map((s) => s.status).join(","));
    check("login limit: 11th shows the plain message in the form", /Too many login attempts for this account\. Try again in \d+ minutes?\./.test(loginAlert), loginAlert);
    check("login limit: over the limit returns 429 with Retry-After", res12.status === 429 && /Too many login attempts/.test(body12.error) && Number(res12.headers.get("retry-after")) > 0, JSON.stringify(out.rateLimits.login.twelfth));

    /* ---------- 4. Email reset page + endpoint (delivery not verifiable on free tier) ---------- */
    {
      const fc = await browser.newContext(desktop);
      const fp = await fc.newPage();
      await fp.goto(SITE + "/forgot-password", { waitUntil: "networkidle" });
      const heading = (await fp.locator("h1").first().innerText()).trim();
      const recoveryLink = await fp.getByRole("link", { name: "Reset with a recovery code" }).getAttribute("href");
      await fp.locator("#email").fill(mainEmail);
      await fp.getByRole("button", { name: "Send reset link" }).click();
      await expect(fp.locator('p[role="status"]')).toContainText("a reset link is on its way", { timeout: 20_000 });
      const statusText = (await fp.locator('p[role="status"]').innerText()).trim();
      out.emailReset = {
        heading,
        recoveryLink,
        statusText,
        emailDeliveryVerified: false,
        note: "Free-tier Supabase built-in SMTP delivery to a student inbox cannot be confirmed from this machine; the reset endpoint answers generically. The recovery-code method above is verified end to end.",
      };
      check("forgot-password offers the recovery-code path", recoveryLink === "/reset-password", recoveryLink);
      await fc.close();
    }

    /* ---------- 5. No admin side: signed-in admin URLs still 404 ---------- */
    const adminPaths = ["/admin", "/admin/login", "/admin/users", "/admin/notes", "/admin/upload", "/admin/dashboard"];
    out.admin.signedIn = [];
    for (const path of adminPaths) {
      const res = await lp.goto(SITE + path, { waitUntil: "networkidle" });
      const headingText = (await lp.locator("h1").first().innerText().catch(() => "")).trim();
      out.admin.signedIn.push({ path, status: res?.status(), heading: headingText });
    }
    // Keep the signed-in session for the header/footer link check.
    await lp.goto(SITE + "/", { waitUntil: "networkidle" });
    const adminLinks = await lp.evaluate(() => [...document.querySelectorAll("header a, footer a, main a")].map((a) => a.getAttribute("href") || "").filter((h) => /admin/i.test(h)));
    out.admin.signedInLinks = adminLinks;
    await loginCtx.close();
  }

  /* ---------- 6. Signup rate limit: 5 per IP per hour ---------- */
  {
    // Find this machine's signup key from the row the first signup just wrote, then clear it so the limit starts at 0.
    const rows = await sbRest("auth_rate_limits?action=eq.signup&order=window_start.desc&limit=5&select=*");
    ipKey = Array.isArray(rows.body) ? rows.body.find((r) => r.count >= 1)?.key || null : null;
    out.rateLimits.signupKeySeen = Boolean(ipKey);
    if (ipKey) await clearRateLimit("signup", ipKey);

    const allowed = [];
    for (let i = 1; i <= 5; i += 1) {
      const res = await fetch(SITE + "/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: `Limit Proof ${i}`, email: limitEmails[i - 1], password: PASSWORD }),
      });
      const body = await res.json().catch(() => ({}));
      allowed.push({ attempt: i, email: limitEmails[i - 1], status: res.status, ok: body.ok === true, recoveryCodeShown: CODE_RE.test(String(body.recoveryCode || "")) });
    }
    // 6th attempt through the signup form: plain message, no account created.
    const sc = await browser.newContext(desktop);
    const sp = await sc.newPage();
    await sp.goto(SITE + "/signup", { waitUntil: "networkidle" });
    await sp.locator("#name").fill("Limit Proof Six");
    await sp.locator("#email").fill(limitEmails[5]);
    await sp.locator("#pw").fill(PASSWORD);
    await sp.locator("#pw2").fill(PASSWORD);
    await sp.getByRole("button", { name: "Create account" }).click();
    await expect(sp.locator('main p[role="alert"]')).toContainText("Too many signup attempts from this connection.", { timeout: 20_000 });
    const signupAlert = (await sp.locator('main p[role="alert"]').innerText()).trim();
    const sixUrl = new URL(sp.url()).pathname;
    await sc.close();
    const userSix = await findUser(limitEmails[5]);
    // 7th attempt raw response with headers.
    const res7 = await fetch(SITE + "/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Limit Proof Seven", email: limitEmails[6], password: PASSWORD }),
    });
    const body7 = await res7.json().catch(() => ({}));
    const userSeven = await findUser(limitEmails[6]);
    const signupRow = ipKey ? await rateRow("signup", ipKey) : null;
    out.rateLimits.signup = {
      limit: "5 attempts per IP per hour",
      allowed,
      sixthUiAlert: signupAlert,
      sixthStayedOnSignup: sixUrl === "/signup",
      sixthCreatedAccount: !!userSix,
      seventh: { status: res7.status, retryAfter: res7.headers.get("retry-after"), body: body7 },
      seventhCreatedAccount: !!userSeven,
      counterRow: signupRow ? { action: signupRow.action, count: signupRow.count } : null,
    };
    check("signup limit: first 5 succeed and return a recovery code", allowed.length === 5 && allowed.every((a) => a.status === 200 && a.ok && a.recoveryCodeShown), allowed.map((a) => a.status).join(","));
    check("signup limit: 6th shows the plain message and creates nothing", /Too many signup attempts from this connection\. Try again in \d+ minutes?\./.test(signupAlert) && !userSix, signupAlert);
    check("signup limit: over the limit returns 429 with Retry-After", res7.status === 429 && /Too many signup attempts/.test(body7.error) && Number(res7.headers.get("retry-after")) > 0 && !userSeven, JSON.stringify(out.rateLimits.signup.seventh));
  }

  /* ---------- 7. Signed-out admin 404s + no admin links in public pages/sitemap/robots ---------- */
  {
    const anon = await pwRequest.newContext();
    out.admin.signedOut = [];
    for (const path of ["/admin", "/admin/login", "/admin/users", "/admin/notes", "/admin/upload", "/admin/dashboard"]) {
      const res = await anon.get(SITE + path, { maxRedirects: 0 });
      out.admin.signedOut.push({ path, status: res.status() });
    }
    const home = await (await anon.get(SITE + "/")).text();
    const sitemap = await (await anon.get(SITE + "/sitemap.xml")).text();
    const robots = await (await anon.get(SITE + "/robots.txt")).text();
    out.admin.links = {
      homeHtmlAdminLinks: [...home.matchAll(/(?:href|action)="([^"]*admin[^"]*)"/gi)].map((m) => m[1]),
      sitemapAdminEntries: [...sitemap.matchAll(/<loc>([^<]*admin[^<]*)<\/loc>/gi)].map((m) => m[1]),
      robotsAdminLines: robots.split(/\r?\n/).filter((l) => /admin/i.test(l)),
      robotsDisallow: robots.split(/\r?\n/).filter((l) => /^Disallow:/i.test(l)),
    };
    const all404 = out.admin.signedOut.every((r) => r.status === 404) && out.admin.signedIn.every((r) => r.status === 404);
    check("every /admin* URL is a real 404, signed out and signed in", all404, JSON.stringify({ out: out.admin.signedOut.map((r) => r.status), in: out.admin.signedIn.map((r) => r.status) }));
    check("no admin link in home HTML, sitemap or robots", out.admin.links.homeHtmlAdminLinks.length === 0 && out.admin.links.sitemapAdminEntries.length === 0 && out.admin.links.robotsAdminLines.length === 0, JSON.stringify(out.admin.links));
    await anon.dispose();
  }
} catch (err) {
  out.error = String(err && err.stack ? err.stack : err).slice(0, 1200);
  console.error("RUN ERROR:", out.error);
} finally {
  try { await browser.close(); } catch {}
  /* ---------- cleanup: delete every throwaway account and rate-limit row this run made ---------- */
  try {
    const deleted = [];
    const stillThere = [];
    for (const email of createdEmails) {
      const u = await findUser(email);
      if (u) {
        const ok = await deleteUser(u.id);
        deleted.push({ email, deleted: ok });
      }
    }
    for (const email of createdEmails) {
      const u = await findUser(email);
      if (u) stillThere.push(email);
      await sbRest(`recovery_codes?email=eq.${encodeURIComponent(email)}`, { method: "DELETE", prefer: "return=minimal" });
      await clearRateLimit("recover", email.toLowerCase());
      await clearRateLimit("reset", email.toLowerCase());
      await clearRateLimit("login", email.toLowerCase());
    }
    if (ipKey) await clearRateLimit("signup", ipKey);
    const rowAfter = ipKey ? await rateRow("signup", ipKey) : null;
    out.cleanup = { usersDeleted: deleted, usersStillPresent: stillThere, signupRowAfterCleanup: rowAfter };
  } catch (e) {
    out.cleanup = { error: String(e).slice(0, 300) };
  }
}

/* ---------- runtime logs from the deployed project ---------- */
try {
  const raw = execSync("vercel.cmd logs --json --since 20m --limit 1000", { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 60_000 });
  const since = startedAt.getTime() - 60_000;
  const authLines = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim().startsWith("{")) continue;
    let rec;
    try { rec = JSON.parse(line); } catch { continue; }
    const d = rec.data || rec;
    const msg = d.message;
    if (typeof msg !== "string" || !msg.includes('"msg":"auth"')) continue;
    const ts = Date.parse(d.timestamp || "");
    if (!Number.isNaN(ts) && ts < since) continue;
    let app;
    try { app = JSON.parse(msg); } catch { continue; }
    authLines.push({ ts: d.timestamp, deploymentId: d.deploymentId, requestPath: d.requestPath, app });
  }
  const pick = (event) => authLines.find((l) => l.app.event === event) || null;
  out.logs = {
    fetchedAt: new Date().toISOString(),
    authLines: authLines.length,
    signup_ok: pick("signup_ok"),
    recover_ok: pick("recover_ok"),
    login_ok: pick("login_ok"),
    login_rate_limited: pick("login_rate_limited"),
    signup_rate_limited: pick("signup_rate_limited"),
    eventsSeen: [...new Set(authLines.map((l) => l.app.event))],
  };
} catch (e) {
  out.logs = { error: String(e.message || e).slice(0, 300) };
}

/* ---------- verdict + report ---------- */
const failures = checks.filter((c) => !c.ok);
out.checks = checks;
out.summary = { allOk: failures.length === 0 && !out.error, total: checks.length, failed: failures.length };

const md = [
  "# Accounts proof (deployed site)",
  "",
  `Generated ${out.generatedAt} against ${SITE}. Output of \`scripts/notes/verify-accounts.mjs\`; do not edit by hand.`,
  "Throwaway accounts were created for this proof and deleted afterwards. No password, recovery code, key or token is recorded here.",
  "",
  `**Result: ${out.summary.allOk ? "PASS" : "FAIL"}** (${checks.length - failures.length}/${checks.length} checks)`,
  ...(out.error ? ["", "Error: `" + out.error.split("\n")[0] + "`"] : []),
  "",
  "## Signup and immediate sign-in (checklist 27)",
  "",
  `- Signup form (\`/signup\`, ${out.signup.email}): first screen after Create account = **${out.signup.firstScreenHeading}**; email-confirmation screens shown = **${out.signup.emailConfirmationScreen}**.`,
  `- Recovery code shown: ${out.signup.recoveryCodeShown}.`,
  `- Session cookie set by signup: ${out.signup.sessionCookieSet ? `yes (SameSite=${out.signup.sessionCookie?.sameSite}, Secure=${out.signup.sessionCookie?.secure}, HttpOnly=${out.signup.sessionCookie?.httpOnly}, value starts with \`base64-\`: ${out.signup.sessionCookie?.valuePrefixBase64})` : "no"}.`,
  `- Auth user \`email_confirmed_at\`: **${out.signup.emailConfirmedAt || "null"}** (confirmed at signup, no mail step).`,
  `- Dashboard after onboarding: h1 **${out.signup.dashboard?.h1 || "-"}**, "My subjects" visible, localStorage auth keys: ${JSON.stringify(out.signup.dashboard?.localStorageAuthKeys || [])}.`,
  "",
  "Signed-in pages:",
  "",
  "| Page | Status | Heading | axe critical / serious |",
  "| --- | --- | --- | --- |",
  ...(out.signup.pages || []).map((p) => `| \`${p.path}\` | ${p.status} | ${p.heading} | ${p.axe.critical} / ${p.axe.serious} |`),
  "",
  "## Password hashing evidence (checklist 29)",
  "",
  "- Schema line, `supabase/schema.sql`:",
  "",
  "```sql",
  "create table if not exists public.profiles (",
  "  id uuid primary key references auth.users(id) on delete cascade,",
  "  full_name text not null default '',",
  "  role text not null default 'student' check (role = 'student'),",
  "  ...",
  ");",
  "-- Recovery codes for password reset without email (service role only, hash only).",
  "create table if not exists public.recovery_codes (",
  "  user_id uuid primary key references auth.users(id) on delete cascade,",
  "  email text not null unique,",
  "  code_hash text not null,",
  "  ...",
  ");",
  "```",
  "",
  `- Live PostgREST schema columns: \`profiles\` = ${JSON.stringify(out.passwordStorage.liveColumns?.profiles || [])}; \`recovery_codes\` = ${JSON.stringify(out.passwordStorage.liveColumns?.recovery_codes || [])}; \`auth_rate_limits\` = ${JSON.stringify(out.passwordStorage.liveColumns?.auth_rate_limits || [])}. No password column exists in any table the app owns; passwords go straight to Supabase Auth (\`auth.users\`, managed by GoTrue and stored hashed) through \`auth.admin.createUser\` and \`signInWithPassword\`, and the app never sees, logs or stores them.`,
  `- Profile row written for the new account has fields: ${JSON.stringify(out.passwordStorage.profileRowKeys || [])}.`,
  `- Recovery code row fields: ${JSON.stringify(out.passwordStorage.recoveryRowKeys || [])}; \`code_hash\` is ${out.passwordStorage.codeHash?.length || 0} hex chars (SHA-256: ${out.passwordStorage.codeHash?.hex}), prefix \`${out.passwordStorage.codeHash?.prefix || "-"}\`; plaintext code present in row: **${out.passwordStorage.plainRecoveryCodeInRow === false ? "no" : "CHECK"}**.`,
  "- Log line from the deployed function (`vercel logs --json`, `console.log` in `src/app/api/auth/signup/route.ts`), containing no password:",
  "",
  "```json",
  ...(out.logs.signup_ok ? [JSON.stringify(out.logs.signup_ok.app)] : ["(signup_ok line not found in the log window)"]),
  ...(out.logs.recover_ok ? [JSON.stringify(out.logs.recover_ok.app)] : []),
  "```",
  "",
  "## Wrong password and recovery-code reset (checklists 27, 28)",
  "",
  `- Wrong password on \`/login\`: alert **"${out.reset.wrongPassword?.alert || "-"}"**, stayed on /login: ${out.reset.wrongPassword?.stayedOnLogin}.`,
  `- \`/reset-password\` with email + recovery code + new password: heading **${out.reset.recovery?.heading || "-"}**, code rotated: ${out.reset.recovery?.codeRotated}, new code shown once: ${out.reset.recovery?.newCodeShown}.`,
  `- Reusing the old code: HTTP **${out.reset.oldCode?.status}** ${JSON.stringify(out.reset.oldCode?.body)}.`,
  `- Old password after reset: alert "${out.reset.oldPassword?.alert || "-"}" (stayed on /login: ${out.reset.oldPassword?.stayedOnLogin}).`,
  `- New password login: landed on **${out.reset.newPasswordLogin?.landedOn || "-"}**, h1 **${out.reset.newPasswordLogin?.h1 || "-"}**.`,
  "",
  "Email reset:",
  "",
  `- \`/forgot-password\`: h1 "${out.emailReset.heading || "-"}"; recovery-code link \`${out.emailReset.recoveryLink || "-"}\`; after sending: "${out.emailReset.statusText || "-"}".`,
  `- ${out.emailReset.note || ""}`,
  "",
  "## Rate limits (checklist 29)",
  "",
  "Login (10 per account per 15 minutes):",
  "",
  `- First 10 attempts with a wrong password: ${(out.rateLimits.login?.first10 || []).map((s) => `${s.attempt}:${s.status}`).join(", ")}.`,
  `- 11th attempt in the login form: alert **"${out.rateLimits.login?.eleventhUiAlert || "-"}"**.`,
  `- Over the limit (raw): HTTP **${out.rateLimits.login?.twelfth?.status}**, \`Retry-After: ${out.rateLimits.login?.twelfth?.retryAfter}\`, body \`${JSON.stringify(out.rateLimits.login?.twelfth?.body)}\`.`,
  `- Counter row at the time: ${JSON.stringify(out.rateLimits.login?.counterRow)}.`,
  "",
  "Signup (5 per IP per hour):",
  "",
  `- First 5 attempts: ${(out.rateLimits.signup?.allowed || []).map((s) => `${s.attempt}:${s.status}(ok=${s.ok}, code=${s.recoveryCodeShown})`).join(", ")}.`,
  `- 6th attempt in the signup form: alert **"${out.rateLimits.signup?.sixthUiAlert || "-"}"**, stayed on /signup: ${out.rateLimits.signup?.sixthStayedOnSignup}, account created: ${out.rateLimits.signup?.sixthCreatedAccount}.`,
  `- Over the limit (raw): HTTP **${out.rateLimits.signup?.seventh?.status}**, \`Retry-After: ${out.rateLimits.signup?.seventh?.retryAfter}\`, body \`${JSON.stringify(out.rateLimits.signup?.seventh?.body)}\`, account created: ${out.rateLimits.signup?.seventhCreatedAccount}.`,
  `- Counter row at the time: ${JSON.stringify(out.rateLimits.signup?.counterRow)}.`,
  "",
  "## No admin side (checklist 30)",
  "",
  "| URL | Signed out | Signed in |",
  "| --- | --- | --- |",
  ...(out.admin.signedOut || []).map((r) => `| \`${r.path}\` | ${r.status} | ${(out.admin.signedIn || []).find((x) => x.path === r.path)?.status ?? "-"} |`),
  "",
  `- Admin links in home HTML: ${JSON.stringify(out.admin.links?.homeHtmlAdminLinks || [])}; in sitemap: ${JSON.stringify(out.admin.links?.sitemapAdminEntries || [])}; in robots.txt: ${JSON.stringify(out.admin.links?.robotsAdminLines || [])}.`,
  `- \`robots.txt\` Disallow lines: ${(out.admin.links?.robotsDisallow || []).map((l) => "`" + l.trim() + "`").join(", ")}.`,
  "",
  "## Signed-out protection (rule 9.8)",
  "",
  "| Page | Status | Location |",
  "| --- | --- | --- |",
  ...(out.signedOut.redirects || []).map((r) => `| \`${r.path}\` | ${r.status} | \`${r.location}\` |`),
  "",
  "## axe on account pages (checklist 31 part)",
  "",
  "| Page | Critical | Serious | All violations |",
  "| --- | --- | --- | --- |",
  ...(out.axe || []).map((a) => `| ${a.label} | ${a.critical} | ${a.serious} | ${a.violations.join(", ") || "none"} |`),
  "",
  "## Checks",
  "",
  ...checks.map((c) => `- ${c.ok ? "PASS" : "FAIL"} ${c.name}${c.ok ? "" : ` (${c.detail})`}`),
  "",
  "## Cleanup",
  "",
  `- Throwaway accounts deleted: ${(out.cleanup.usersDeleted || []).filter((d) => d.deleted).length}; still present: ${JSON.stringify(out.cleanup.usersStillPresent || [])}.`,
  `- Signup rate-limit row after cleanup: ${out.cleanup.signupRowAfterCleanup ? "STILL PRESENT" : "removed"}${out.cleanup.error ? ` (cleanup error: ${out.cleanup.error})` : ""}.`,
  "",
  "## Auth log events seen on the deployment in this window",
  "",
  `Events: ${JSON.stringify(out.logs.eventsSeen || out.logs.error || [])}`,
  "",
].join("\n");
await writeFile(`${DATA_DIR}/notes-accounts-proof.json`, JSON.stringify(out, null, 2) + "\n", "utf8");
await writeFile(`${DATA_DIR}/notes-accounts-proof.md`, md, "utf8");
console.log(`wrote data/notes-accounts-proof.md — ${out.summary.allOk ? "PASS" : "FAIL"} (${checks.length - failures.length}/${checks.length})`);
if (out.error) console.log(out.error.split("\n").slice(0, 3).join("\n"));
for (const fcheck of failures) console.log("FAIL:", fcheck.name, "—", String(fcheck.detail).slice(0, 200));
process.exit(out.summary.allOk ? 0 : 1);
