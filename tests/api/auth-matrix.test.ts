/**
 * API authorisation matrix against the live Supabase project.
 * Exercises three identities - logged out (anon), student A, student B -
 * to prove that Postgres RLS and column privileges hold even when the HTTP API
 * is called directly, bypassing the Next.js UI. There is no admin side.
 *
 * Test accounts are created by scripts/seed-test-users.mjs and removed by
 * scripts/cleanup-test-users.mjs. Skips when the local test env is absent.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gpaaftblnwmhhhrawwoa.supabase.co";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_EDfyjOJQDAExTyPvHwFVSg_9qirjbRm";
const PASSWORD = process.env.CS_TEST_PASSWORD || "";
const EMAIL_A = process.env.E2E_STUDENT_A_EMAIL || "cs.test.student.a@example.com";
const EMAIL_B = process.env.E2E_STUDENT_B_EMAIL || "cs.test.student.b@example.com";
const configured = Boolean(PASSWORD && EMAIL_A && EMAIL_B);

const USER_TABLES = ["profiles", "bookmarks", "personal_notes", "study_plans", "student_subjects", "student_progress"] as const;

describe.skipIf(!configured)("API auth matrix (logged out / student A / student B)", () => {
  const anon = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  let a: SupabaseClient, b: SupabaseClient;
  let idA = "", idB = "";

  beforeAll(async () => {
    a = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
    b = createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
    const [ra, rb] = await Promise.all([
      a.auth.signInWithPassword({ email: EMAIL_A, password: PASSWORD }),
      b.auth.signInWithPassword({ email: EMAIL_B, password: PASSWORD }),
    ]);
    if (ra.error || rb.error) throw new Error(`Test sign-in failed: ${ra.error?.message || rb.error?.message}`);
    idA = ra.data.user!.id; idB = rb.data.user!.id;
    await a.from("bookmarks").delete().eq("user_id", idA);
    await a.from("personal_notes").delete().eq("user_id", idA);
    await a.from("study_plans").delete().eq("user_id", idA);
    await b.from("bookmarks").delete().eq("user_id", idB);
    await b.from("personal_notes").delete().eq("user_id", idB);
    await b.from("study_plans").delete().eq("user_id", idB);
  });

  afterAll(async () => {
    if (a) await a.from("bookmarks").delete().eq("user_id", idA);
    if (b) await b.from("bookmarks").delete().eq("user_id", idB);
    await Promise.all([a?.auth.signOut(), b?.auth.signOut()]);
  });

  describe("logged out (anon key, no session)", () => {
    it("reads zero rows from every user-data table", async () => {
      for (const table of USER_TABLES) {
        const { data, error } = await anon.from(table).select("*");
        expect(error, `${table}: ${error?.message}`).toBeNull();
        expect(data, table).toEqual([]);
      }
    });

    it("cannot read the service-role tables or call the rate-limit function", async () => {
      const rl = await anon.from("auth_rate_limits").select("*");
      expect(rl.error).not.toBeNull();
      const rc = await anon.from("recovery_codes").select("*");
      expect(rc.error).not.toBeNull();
      const rpc = await anon.rpc("consume_auth_attempt", { p_action: "login", p_key: "x@example.com", p_limit: 10, p_window_seconds: 900 });
      expect(rpc.error).not.toBeNull();
    });

    it("cannot write to any user-data table", async () => {
      const bm = await anon.from("bookmarks").insert({ user_id: idA, title: "anon", href: "/x", kind: "Subject" });
      expect(bm.error).not.toBeNull();
      const nt = await anon.from("personal_notes").insert({ user_id: idA, title: "anon", body: "x" });
      expect(nt.error).not.toBeNull();
      const pl = await anon.from("study_plans").insert({ user_id: idA, title: "anon", planned_on: "2027-01-01" });
      expect(pl.error).not.toBeNull();
      const pr = await anon.from("profiles").update({ full_name: "Hacked" }).eq("id", idA);
      expect(pr.error).not.toBeNull();
    });

    it("can still read the published account subjects (nine rows, Class 12 Economics split)", async () => {
      const { data, error } = await anon.from("subjects").select("slug").eq("status", "published");
      expect(error).toBeNull();
      const slugs = (data || []).map((r) => r.slug);
      expect(slugs).toHaveLength(9);
      expect(slugs).toContain("introductory-macroeconomics");
      expect(slugs).toContain("indian-economic-development");
    });
  });

  describe("student A", () => {
    let bookmarkA = "";

    it("can create and read their own bookmark", async () => {
      const { data, error } = await a.from("bookmarks").insert({ user_id: idA, title: "A private bookmark", href: "/classes/11/subjects/accountancy", kind: "Subject" }).select("*").single();
      expect(error, error?.message).toBeNull();
      bookmarkA = data!.id;
      const read = await a.from("bookmarks").select("*").eq("id", bookmarkA);
      expect(read.error).toBeNull();
      expect(read.data).toHaveLength(1);
    });

    it("sees only their own bookmark, never student B's", async () => {
      const seeded = await b.from("bookmarks").insert({ user_id: idB, title: "B private bookmark", href: "/classes/12/subjects/introductory-macroeconomics", kind: "Subject" }).select("*").single();
      expect(seeded.error, seeded.error?.message).toBeNull();
      const list = await a.from("bookmarks").select("id,title");
      expect(list.error).toBeNull();
      expect(list.data!.map((r) => r.id)).toEqual([bookmarkA]);
      const direct = await a.from("bookmarks").select("*").eq("id", seeded.data!.id);
      expect(direct.data).toEqual([]);
    });

    it("cannot insert a row owned by student B", async () => {
      const r = await a.from("bookmarks").insert({ user_id: idB, title: "forged", href: "/x", kind: "Subject" });
      expect(r.error).not.toBeNull();
    });

    it("cannot update or delete student B's rows (0 rows affected, data unchanged)", async () => {
      const other = await b.from("bookmarks").select("id,title").single();
      const upd = await a.from("bookmarks").update({ title: "tampered" }).eq("id", other.data!.id).select("id");
      expect(upd.data ?? []).toEqual([]);
      const del = await a.from("bookmarks").delete().eq("id", other.data!.id).select("id");
      expect(del.data ?? []).toEqual([]);
      const still = await b.from("bookmarks").select("title").eq("id", other.data!.id).single();
      expect(still.data?.title).toBe("B private bookmark");
    });

    it("cannot read or edit student B's profile", async () => {
      const read = await a.from("profiles").select("*").eq("id", idB);
      expect(read.data).toEqual([]);
      const upd = await a.from("profiles").update({ full_name: "Tampered" }).eq("id", idB).select("id");
      expect(upd.data ?? []).toEqual([]);
      const direct = await b.from("profiles").select("full_name").eq("id", idB).single();
      expect(direct.data?.full_name).toBe("Test Student B");
    });

    it("cannot change their own role and the role column accepts only student", async () => {
      const r = await a.from("profiles").update({ role: "admin" }).eq("id", idA).select("role");
      expect(r.error, "role column must not be updatable by students").not.toBeNull();
      const check = await a.from("profiles").select("role").eq("id", idA).single();
      expect(check.data?.role).toBe("student");
    });

    it("cannot delete or re-insert their profile", async () => {
      const del = await a.from("profiles").delete().eq("id", idA);
      expect(del.error).not.toBeNull();
      const ins = await a.from("profiles").insert({ id: idA, full_name: "clone", role: "admin" });
      expect(ins.error).not.toBeNull();
      const still = await a.from("profiles").select("id").eq("id", idA).single();
      expect(still.data?.id).toBe(idA);
    });

    it("can still update their own safe profile fields", async () => {
      const r = await a.from("profiles").update({ class_level: 11, goal: "Board distinction", subject_slugs_11: ["accountancy", "business-studies"] }).eq("id", idA).select("class_level,goal").single();
      expect(r.error, r.error?.message).toBeNull();
      expect(r.data?.goal).toBe("Board distinction");
    });

    it("can manage their own notes and planner items but not B's", async () => {
      const note = await a.from("personal_notes").insert({ user_id: idA, title: "A note", body: "private" }).select("*").single();
      expect(note.error).toBeNull();
      const forgedNote = await a.from("personal_notes").insert({ user_id: idB, title: "forged", body: "x" });
      expect(forgedNote.error).not.toBeNull();
      const forgedPlan = await a.from("study_plans").insert({ user_id: idB, title: "forged", planned_on: "2027-02-01" });
      expect(forgedPlan.error).not.toBeNull();
      const ownPlan = await a.from("study_plans").insert({ user_id: idA, title: "Revise", planned_on: "2027-02-01" }).select("*").single();
      expect(ownPlan.error).toBeNull();
      await a.from("personal_notes").delete().eq("id", note.data!.id);
      await a.from("study_plans").delete().eq("id", ownPlan.data!.id);
    });

    it("cannot write subjects, notifications or use the rate-limit function", async () => {
      const ins = await a.from("subjects").insert({ slug: "hacked", name: "Hacked", status: "published" });
      expect(ins.error).not.toBeNull();
      const upd = await a.from("subjects").update({ name: "Hacked" }).eq("slug", "accountancy").select("id");
      expect(upd.data ?? []).toEqual([]);
      const note = await a.from("notifications").insert({ title: "Fake", body: "x" }).select("id");
      expect(note.error).not.toBeNull();
      const rpc = await a.rpc("consume_auth_attempt", { p_action: "login", p_key: "x@example.com", p_limit: 10, p_window_seconds: 900 });
      expect(rpc.error).not.toBeNull();
      const rc = await a.from("recovery_codes").select("*");
      expect(rc.error).not.toBeNull();
    });
  });
});
