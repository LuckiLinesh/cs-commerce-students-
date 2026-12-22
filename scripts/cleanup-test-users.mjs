// Deletes the automated test accounts created by scripts/seed-test-users.mjs.
// Usage: node scripts/cleanup-test-users.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) { console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const emails = new Set([
  (process.env.E2E_STUDENT_A_EMAIL || "cs.test.student.a@example.com").toLowerCase(),
  (process.env.E2E_STUDENT_B_EMAIL || "cs.test.student.b@example.com").toLowerCase(),
  // Retired round-1 admin fixture: there is no admin side any more.
  "cs.test.admin@example.com",
]);
const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
for (const u of list.data.users) {
  if (u.email && emails.has(u.email.toLowerCase())) {
    const { error } = await admin.auth.admin.deleteUser(u.id);
    console.log(u.email, error ? `failed: ${error.message}` : "deleted");
  }
}
