// Single source of truth for roles and permissions. Both the edge middleware guard
// and the UI call into this module so access rules can never drift apart.
// There is no admin side: every account is a student account and only the
// student's own dashboard, planner, bookmarks and personal notes are gated.
export type Role = "student";

export type Permission = "dashboard.access" | "planner.manage" | "notes.manage" | "bookmarks.manage";

const PERMISSIONS: Record<Role, readonly Permission[]> = {
  student: ["dashboard.access", "planner.manage", "notes.manage", "bookmarks.manage"],
};

/** Normalise an untrusted value (JWT claim, profile row, form input) to the only role. */
export function normaliseRole(value: unknown): Role {
  void value;
  return "student";
}

export function permissionsFor(role: unknown): readonly Permission[] {
  return PERMISSIONS[normaliseRole(role)];
}

export function can(role: unknown, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}

/** Route classification used by middleware (server-side, before anything renders). */
export function isProtectedPath(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

/** There is no admin route. Leftover admin URLs are handled as not found. */
export function isLegacyAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
