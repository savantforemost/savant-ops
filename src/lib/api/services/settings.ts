import { endpoints, USE_MOCKS } from "../config";
import { ApiError, http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { mockCurrentAdmin } from "../mock/session";
import { delay, fail, nextId, notFound } from "../mock/utils";
import type {
  AdminRole,
  AdminSession,
  Administrator,
  CountryPricingSettings,
  InviteAdminInput,
  UpdateCountryPricingSettingsInput,
  WorkspaceSettings,
} from "../types";
import { mapBackendRoles, toBackendRole } from "./session";

const roleName: Record<AdminRole, string> = {
  super_admin: "SUPER_ADMIN",
  finance_admin: "FINANCE_ADMIN",
  compliance_officer: "COMPLIANCE_OFFICER",
  dispute_arbitrator: "DISPUTE_ARBITRATOR",
  support_agent: "SUPPORT_AGENT",
};

export async function getWorkspace(): Promise<WorkspaceSettings> {
  if (USE_MOCKS) return delay(db.workspace);
  const ng = await getCountryPricingSettings("NG");
  return {
    market: ng.country,
    currency: ng.currency,
    commission: {
      independent: ng.standardCommissionBps / 100,
      certified: ng.certifiedCommissionBps / 100,
    },
    releaseCapabilitiesEnabled: true,
    privacy: "Masked PII · NDPA consent enforced",
  };
}

export async function listPricingSettings(): Promise<CountryPricingSettings[]> {
  if (USE_MOCKS) {
    return delay([
      {
        country: "NG",
        currency: "NGN",
        standardCommissionBps: 1500,
        proEliteCommissionBps: 1000,
        certifiedCommissionBps: 2000,
        lateCancellationFeeSubunits: "200000",
        stepUpPayoutThresholdSubunits: "10000000",
        enforceKycSpendingLimits: false,
        tierLimits: null,
        autoReleaseHours: 72,
        disputeEvidenceHours: 48,
        disputeDualApprovalThresholdSubunits: null,
        updatedBy: null,
        updatedAt: null,
      },
    ]);
  }
  return http<CountryPricingSettings[]>(endpoints.pricingSettings);
}

export async function getCountryPricingSettings(country: string): Promise<CountryPricingSettings> {
  if (USE_MOCKS) {
    const all = await listPricingSettings();
    return all[0];
  }
  return http<CountryPricingSettings>(endpoints.countryPricingSettings(country));
}

export async function updateCountryPricingSettings(
  country: string,
  input: UpdateCountryPricingSettingsInput,
): Promise<CountryPricingSettings> {
  if (USE_MOCKS) {
    const current = await getCountryPricingSettings(country);
    return delay({ ...current, ...input, updatedAt: new Date().toISOString() });
  }
  return http<CountryPricingSettings>(endpoints.countryPricingSettings(country), {
    method: "PATCH",
    body: input,
  });
}

export async function listAdministrators(): Promise<Administrator[]> {
  if (USE_MOCKS) return delay(db.administrators);
  const res = await http<{
    users: Array<{
      id: string;
      fullName: string;
      email: string | null;
      role: string;
      roles?: string[];
      isSuspended?: boolean;
      lastActiveAt?: string | null;
      createdAt: string;
    }>;
  }>(endpoints.administrators, { query: { page: 1, limit: 100 } });

  return res.users
    .filter((u) => u.role !== "USER" || (u.roles && u.roles.some((r) => r !== "USER")))
    .map((u) => {
      const assigned = mapBackendRoles(u.role, u.roles);
      const primary = assigned[0] ?? "support_agent";
      return {
        id: u.id,
        name: u.fullName,
        email: u.email ?? "",
        role: primary,
        roles: assigned.length > 0 ? assigned : [primary],
        status: "active",
        lastActiveAt: u.lastActiveAt ?? null,
        twoFactorEnabled: true,
      };
    });
}

export async function listSessions(): Promise<AdminSession[]> {
  if (USE_MOCKS) return delay(db.sessions);
  const rows = await http<
    Array<{ id: string; deviceFingerprint?: string | null; ipAddress?: string | null; lastActiveAt?: string; createdAt: string }>
  >(endpoints.sessions);
  return rows.map((s, idx) => ({
    id: s.id,
    device: s.deviceFingerprint ?? "Web session",
    location: s.ipAddress ?? "—",
    lastActiveAt: s.lastActiveAt ?? s.createdAt,
    current: idx === 0,
  }));
}

export async function inviteAdministrator(
  input: InviteAdminInput,
): Promise<Administrator & { inviteToken?: string; expiresAt?: string }> {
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
    return delay({ ...admin, inviteToken: "mock-invite-token" });
  }
  const res = await http<{
    id: string;
    email: string;
    role: string;
    status: string;
    expiresAt: string;
    inviteToken: string;
  }>(endpoints.invitations, {
    method: "POST",
    body: {
      email: input.email.trim().toLowerCase(),
      role: toBackendRole(input.role),
    },
  });
  return {
    id: res.id,
    name: input.name.trim() || res.email,
    email: res.email,
    role: input.role,
    status: "invited",
    lastActiveAt: null,
    twoFactorEnabled: true,
    inviteToken: res.inviteToken,
    expiresAt: res.expiresAt,
  };
}

export async function listInvitations(): Promise<
  Array<{ id: string; email: string; role: string; status: string; expiresAt: string; createdAt: string }>
> {
  if (USE_MOCKS) return delay([]);
  return http(endpoints.invitations);
}

export async function revokeInvitation(id: string): Promise<void> {
  if (USE_MOCKS) return delay(undefined);
  await http(`${endpoints.invitations}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function changeAdministratorRoles(
  id: string,
  nextRoles: Exclude<AdminRole, "super_admin">[],
): Promise<Administrator> {
  const unique = Array.from(new Set(nextRoles));
  if (USE_MOCKS) {
    const denied = forbidden("admins.manage");
    if (denied) return denied;
    const admin = db.administrators.find((a) => a.id === id);
    if (!admin) return notFound("Administrator");
    if (admin.id === mockCurrentAdmin().id) return fail("You cannot change your own role.", 409, "self_change");
    const before = admin.role;
    admin.role = unique[0];
    admin.roles = unique;
    recordAudit({
      event: "Role changed",
      category: "account_access",
      target: { id: admin.id, label: admin.name },
      changes: [
        { label: "Role · before", value: roleName[before] },
        { label: "Role · after", value: unique.map((r) => roleName[r]).join(", ") },
      ],
      reason: null,
    });
    return delay(admin);
  }
  const backendRoles = unique.map(toBackendRole);
  const updated = await http<{
    id: string;
    fullName: string;
    email: string | null;
    role: string;
    roles?: string[];
    createdAt: string;
  }>(endpoints.userRole(id), { method: "PATCH", body: { roles: backendRoles } });
  const mapped = mapBackendRoles(updated.role, updated.roles);
  return {
    id: updated.id,
    name: updated.fullName,
    email: updated.email ?? "",
    role: mapped[0] ?? unique[0],
    roles: mapped.length > 0 ? mapped : unique,
    status: "active",
    lastActiveAt: updated.createdAt,
    twoFactorEnabled: true,
  };
}

export async function changeAdministratorRole(id: string, role: Exclude<AdminRole, "super_admin">): Promise<Administrator> {
  return changeAdministratorRoles(id, [role]);
}

export async function removeAdministrator(id: string, reason: string): Promise<void> {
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
  await http(endpoints.userRole(id), { method: "PATCH", body: { role: "USER" } });
}
