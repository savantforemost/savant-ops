import type { AdminRole, CurrentAdmin } from "../types";

/**
 * Mock-only session. The role is chosen in the workspace menu ("Preview as")
 * and persisted by the session store; mock services use it to enforce the
 * same permissions the backend will.
 */
const adminsByRole: Record<AdminRole, CurrentAdmin> = {
  super_admin: { id: "ADM-001", name: "Admin A.", email: "admin-a@example.com", role: "super_admin" },
  administrator: { id: "ADM-002", name: "Admin B.", email: "admin-b@example.com", role: "administrator" },
  viewer: { id: "ADM-900", name: "Viewer", email: "viewer@example.com", role: "viewer" },
};

let role: AdminRole = "super_admin";

export function setMockRole(next: AdminRole) {
  role = next;
}

export const mockCurrentAdmin = (): CurrentAdmin => adminsByRole[role];
