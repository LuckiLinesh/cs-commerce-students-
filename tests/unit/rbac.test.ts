import { describe, it, expect } from "vitest";
import { can, normaliseRole, isLegacyAdminPath, isProtectedPath, permissionsFor } from "@/lib/rbac";

describe("centralised RBAC (students only)", () => {
  it("normalises every value to the only role, student", () => {
    for (const v of [undefined, null, "", "owner", "ADMIN", "admin", "superadmin", 1, {}]) {
      expect(normaliseRole(v)).toBe("student");
    }
  });

  it("lets authenticated students use personal study tools", () => {
    for (const p of ["dashboard.access", "planner.manage", "notes.manage", "bookmarks.manage"] as const) {
      expect(can("student", p)).toBe(true);
    }
  });

  it("has no admin permissions at all", () => {
    for (const v of ["admin", "student", undefined]) {
      expect(permissionsFor(v).some((p) => String(p).startsWith("admin."))).toBe(false);
    }
  });

  it("classifies protected paths precisely and never protects /admin", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/notes")).toBe(true);
    expect(isProtectedPath("/dashboardx")).toBe(false);
    expect(isProtectedPath("/admin")).toBe(false);
    expect(isProtectedPath("/admin/users")).toBe(false);
    expect(isProtectedPath("/classes/11")).toBe(false);
    expect(isLegacyAdminPath("/administrator")).toBe(false);
    expect(isLegacyAdminPath("/admin")).toBe(true);
    expect(isLegacyAdminPath("/admin/users")).toBe(true);
  });
});
