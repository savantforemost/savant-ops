import type { AdminRole } from "@/lib/api/types";

/**
 * Role-based access, from the Figma "Roles & permissions" matrix.
 * The backend must enforce the same rules; the UI only hides what a role
 * cannot do.
 */
export type Permission =
  | "records.view"
  | "accounts.suspend"
  | "users.manage"
  | "certification.manage"
  | "admins.manage"
  | "data.export";

type Access = "allowed" | "denied" | "requires_permission";

const matrix: Record<Permission, Record<AdminRole, Access>> = {
  "records.view": { super_admin: "allowed", administrator: "allowed", viewer: "allowed" },
  "accounts.suspend": { super_admin: "allowed", administrator: "allowed", viewer: "denied" },
  "users.manage": { super_admin: "allowed", administrator: "denied", viewer: "denied" },
  "certification.manage": { super_admin: "allowed", administrator: "denied", viewer: "denied" },
  "admins.manage": { super_admin: "allowed", administrator: "denied", viewer: "denied" },
  "data.export": { super_admin: "requires_permission", administrator: "denied", viewer: "denied" },
};

export const permissionLabels: Record<Permission, string> = {
  "records.view": "View assigned marketplace records",
  "accounts.suspend": "Suspend / restore accounts",
  "users.manage": "Create / delete users",
  "certification.manage": "Grant / revoke certification",
  "admins.manage": "Manage administrator access",
  "data.export": "Export sensitive data",
};

export const permissionRows = (Object.keys(matrix) as Permission[]).map((permission) => ({
  permission,
  label: permissionLabels[permission],
  access: matrix[permission],
}));

/** True only when the role has the permission outright. */
export function can(role: AdminRole | null | undefined, permission: Permission) {
  return !!role && matrix[permission][role] === "allowed";
}

export const roles: AdminRole[] = ["super_admin", "administrator", "viewer"];

/** As shown in tables and settings ("SUPER_ADMIN", "Administrator", "Viewer"). */
export const roleLabel: Record<AdminRole, string> = {
  super_admin: "SUPER_ADMIN",
  administrator: "Administrator",
  viewer: "Viewer",
};

/** As shown under the workspace name and in the permissions matrix. */
export const roleTitle: Record<AdminRole, string> = {
  super_admin: "Super admin",
  administrator: "Administrator",
  viewer: "Viewer",
};

export const roleDescription: Record<AdminRole, string> = {
  super_admin: "Full access, including team management, certification and deletion.",
  administrator: "Review accounts and suspend or restore access. No team management, certification or deletion.",
  viewer: "Read assigned records only. No edits, exports or administrative actions.",
};

/** Route prefixes each role may open. `null` means every route. */
const routeAccess: Record<AdminRole, string[] | null> = {
  super_admin: null,
  administrator: null,
  viewer: ["/users", "/settings"],
};

export function canOpenRoute(role: AdminRole | null | undefined, pathname: string) {
  if (!role) return false;
  const allowed = routeAccess[role];
  return allowed === null || allowed.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Sidebar items per role. The Viewer sees only Users (Figma "Viewer" screens). */
export function showInNav(role: AdminRole | null | undefined, href: string) {
  if (role === "viewer") return href === "/users";
  return canOpenRoute(role, href);
}

export const homeRoute = (role: AdminRole | null | undefined) => (role === "viewer" ? "/users" : "/overview");
