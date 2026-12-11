import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { mockCurrentAdmin } from "../mock/session";
import { delay, fail, nextId, notFound } from "../mock/utils";
import type { AdminRole, AdminSession, Administrator, InviteAdminInput, WorkspaceSettings } from "../types";

const roleName: Record<AdminRole, string> = { super_admin: "SUPER_ADMIN", administrator: "Administrator", viewer: "Viewer" };

export function getWorkspace(): Promise<WorkspaceSettings> {
  if (USE_MOCKS) return delay(db.workspace);
  return http<WorkspaceSettings>(endpoints.workspace);
}

export function listAdministrators(): Promise<Administrator[]> {
  if (USE_MOCKS) return delay(db.administrators);
  return http<Administrator[]>(endpoints.administrators);
}

export function listSessions(): Promise<AdminSession[]> {
  if (USE_MOCKS) return delay(db.sessions);
  return http<AdminSession[]>(endpoints.sessions);
}

export function inviteAdministrator(input: InviteAdminInput): Promise<Administrator> {
  if (USE_MOCKS) {
    const denied = forbidden("admins.manage");
    if (denied) return denied;
    const email = input.email.trim().toLowerCase();
    if (db.administrators.some((a) => a.email.toLowerCase() === email)) {
      return fail("The invitation could not be sent. Check the email address and try again.", 409, "email_taken");
    }
    const admin: Administrator = {
      id: nextId("ADM", db.administrators.map((a) => a.id), 3),
      name: input.name.trim(),
      email,
      role: input.role,
      status: "invited",
      lastActiveAt: null,
      twoFactorEnabled: false,
    };
    db.administrators.push(admin);
    recordAudit({ event: "Administrator invited", category: "account_access", target: { id: admin.id, label: admin.name }, changes: [{ label: "Role", value: roleName[admin.role] }], reason: null });
    return delay(admin);
  }
  return http<Administrator>(endpoints.invitations, { method: "POST", body: input });
}

export function changeAdministratorRole(id: string, role: Exclude<AdminRole, "super_admin">): Promise<Administrator> {
  if (USE_MOCKS) {
    const denied = forbidden("admins.manage");
    if (denied) return denied;
    const admin = db.administrators.find((a) => a.id === id);
    if (!admin) return notFound("Administrator");
    if (admin.id === mockCurrentAdmin().id) return fail("You cannot change your own role.", 409, "self_change");
    const before = admin.role;
    admin.role = role;
    recordAudit({
      event: "Role changed",
      category: "account_access",
      target: { id: admin.id, label: admin.name },
      changes: [
        { label: "Role · before", value: roleName[before] },
        { label: "Role · after", value: roleName[role] },
      ],
      reason: null,
    });
    return delay(admin);
  }
  return http<Administrator>(endpoints.administrator(id), { method: "PATCH", body: { role } });
}

export function removeAdministrator(id: string, reason: string): Promise<void> {
  if (USE_MOCKS) {
    const denied = forbidden("admins.manage") ?? requireReason(reason);
    if (denied) return denied;
    const admin = db.administrators.find((a) => a.id === id);
    if (!admin) return notFound("Administrator");
    const superAdmins = db.administrators.filter((a) => a.role === "super_admin");
    if (admin.id === mockCurrentAdmin().id || (admin.role === "super_admin" && superAdmins.length === 1)) {
      return fail("You cannot remove your own account or the last Super Admin.", 409, "removal_blocked");
    }
    db.administrators.splice(db.administrators.indexOf(admin), 1);
    recordAudit({ event: "Administrator removed", category: "account_access", target: { id: admin.id, label: admin.name }, changes: [{ label: "Sessions", value: "Revoked" }], reason: reason.trim() });
    return delay(undefined);
  }
  return http<void>(endpoints.administrator(id), { method: "DELETE", body: { reason } });
}
