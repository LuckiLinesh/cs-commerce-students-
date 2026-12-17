/** Single source of truth for roles and permissions. Both the edge middleware guard
 *  and the UI call into this module so access rules can never drift apart.
 *  Database-level enforcement lives in Postgres RLS + guard_profile_role(). */
export type Role = "student" | "admin";

export type Permission =
  | "dashboard.access"
  | "planner.manage"
  | "notes.manage"
  | "bookmarks.manage"
  | "admin.access"
  | "admin.content.manage"
  | "admin.users.view";

const PERMISSIONS: Record<Role, readonly Permission[]> = {
  student: ["dashboard.access", "planner.manage", "notes.manage", "bookmarks.manage"],
  admin: [
    "dashboard.access",
    "planner.manage",
    "notes.manage",
    "bookmarks.manage",
    "admin.access",
    "admin.content.manage",
    "admin.users.view",
  ],
};

/** Normalise an untrusted value (JWT claim, profile row, form input) to a known role. */
export function normaliseRole(value: unknown): Role {
  return value === "admin" ? "admin" : "student";
}

export function permissionsFor(role: unknown): readonly Permission[] {
  return PERMISSIONS[normaliseRole(role)];
}

export function can(role: unknown, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}

export function isAdminRole(role: unknown): boolean {
  return normaliseRole(role) === "admin";
}

/** Route classification used by middleware (server-side, before anything renders). */
export function isProtectedPath(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/") || isAdminPath(pathname);
}

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Where an authenticated-but-unauthorised user should be sent. */
export function fallbackFor(pathname: string): string {
  return isAdminPath(pathname) ? "/dashboard" : "/login";
}
