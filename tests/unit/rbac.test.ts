import { describe, it, expect } from "vitest";
import { can, normaliseRole, isAdminRole, isProtectedPath, isAdminPath, permissionsFor } from "@/lib/rbac";

describe("centralised RBAC", () => {
  it("defaults unknown values to student (deny by default)", () => {
    for (const v of [undefined, null, "", "owner", "ADMIN", "superadmin", 1, {}]) {
      expect(normaliseRole(v)).toBe("student");
    }
    expect(normaliseRole("admin")).toBe("admin");
  });

  it("grants admin.access only to admins", () => {
    expect(can("admin", "admin.access")).toBe(true);
    expect(can("student", "admin.access")).toBe(false);
    expect(can(undefined, "admin.access")).toBe(false);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("student")).toBe(false);
  });

  it("lets every authenticated role use personal study tools", () => {
    for (const role of ["student", "admin"]) {
      expect(can(role, "dashboard.access")).toBe(true);
      expect(can(role, "planner.manage")).toBe(true);
      expect(can(role, "notes.manage")).toBe(true);
      expect(can(role, "bookmarks.manage")).toBe(true);
    }
  });

  it("does not leak admin permissions into the student role", () => {
    expect(permissionsFor("student").some(p => p.startsWith("admin."))).toBe(false);
  });

  it("classifies protected paths precisely", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/notes")).toBe(true);
    expect(isProtectedPath("/dashboardx")).toBe(false);
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/users")).toBe(true);
    expect(isProtectedPath("/classes/11")).toBe(false);
    expect(isAdminPath("/administrator")).toBe(false);
    expect(isAdminPath("/admin")).toBe(true);
  });
});
