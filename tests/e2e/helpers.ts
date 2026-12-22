import { expect, type Page, type APIRequestContext } from "@playwright/test";

export const PASSWORD = process.env.CS_TEST_PASSWORD || "";
export const EMAIL_A = process.env.E2E_STUDENT_A_EMAIL || "";
export const EMAIL_B = process.env.E2E_STUDENT_B_EMAIL || "";
export const hasAccounts = Boolean(PASSWORD && EMAIL_A && EMAIL_B);

export async function signIn(page: Page, email: string, password: string = PASSWORD) {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#pw").fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => new URL(url).pathname === "/dashboard", { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "My subjects" })).toBeVisible();
}

/** Deletes a throwaway auth user through the Supabase admin API (service key never reaches the browser). */
export async function deleteTestUserByEmail(request: APIRequestContext, email: string) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const list = await request.get(`${url}/auth/v1/admin/users?page=1&per_page=1000`, { headers });
  if (!list.ok()) return;
  const body = await list.json();
  for (const u of body.users || []) {
    if (u.email === email) await request.delete(`${url}/auth/v1/admin/users/${u.id}`, { headers });
  }
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "page must not scroll horizontally").toBeLessThanOrEqual(1);
}
