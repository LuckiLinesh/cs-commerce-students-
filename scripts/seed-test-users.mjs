// Creates (or refreshes) two confirmed student test accounts for the automated auth-matrix
// and end-to-end tests. Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
// environment. Never run this against real student data; delete the accounts with
// scripts/cleanup-test-users.mjs afterwards.
//
// Usage: node scripts/seed-test-users.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const PASSWORD = process.env.CS_TEST_PASSWORD;
if (!PASSWORD) {
  console.error("Missing CS_TEST_PASSWORD (use a throwaway test password, never a real one)");
  process.exit(1);
}
const users = [
  { key: "STUDENT_A", email: process.env.E2E_STUDENT_A_EMAIL || "cs.test.student.a@example.com", full_name: "Test Student A", picks: { cls: 11, current: ["accountancy", "business-studies"], other: ["introductory-macroeconomics", "english-core"] } },
  { key: "STUDENT_B", email: process.env.E2E_STUDENT_B_EMAIL || "cs.test.student.b@example.com", full_name: "Test Student B", picks: { cls: 12, current: ["introductory-macroeconomics", "english-core"], other: ["accountancy", "business-studies"] } },
];

const out = {};
for (const u of users) {
  let userId;
  const created = await admin.auth.admin.createUser({ email: u.email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: u.full_name } });
  if (created.error && !/already/i.test(created.error.message) && !/exists/i.test(created.error.message)) {
    console.error("createUser failed", u.email, created.error.message);
    process.exit(1);
  }
  if (created.data?.user) {
    userId = created.data.user.id;
  } else {
    const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    userId = list.data.users.find((x) => x.email === u.email)?.id;
    if (!userId) { console.error("could not find existing user", u.email); process.exit(1); }
    await admin.auth.admin.updateUserById(userId, { password: PASSWORD, email_confirm: true });
  }
  // Upsert the student profile row (the signup trigger also creates one). No role field: students only.
  const { error: profileError } = await admin.from("profiles").upsert({
    id: userId,
    full_name: u.full_name,
    class_level: u.picks.cls,
    academic_session: "2026-27",
    goal: "",
    subject_slugs: u.picks.current,
    subject_slugs_11: u.picks.cls === 11 ? u.picks.current : u.picks.other,
    subject_slugs_12: u.picks.cls === 12 ? u.picks.current : u.picks.other,
    compact_cards: false,
  }, { onConflict: "id" });
  if (profileError) { console.error("profile upsert failed", u.email, profileError.message); process.exit(1); }
  out[u.key] = { id: userId, email: u.email };
}
console.log(JSON.stringify({ users: out }, null, 2));
