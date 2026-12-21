import { endpoints, USE_MOCKS } from "../config";
import { ApiError, http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { delay, fail, inList, matches, nextId, notFound, nowIso, paginate } from "../mock/utils";
import type { AdminRole, CreateUserInput, DeleteUserInput, ListUsersParams, Paginated, User } from "../types";
import { mapBackendRoles, toBackendRole } from "./session";

interface BackendUser {
  id: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  avatarUrl?: string | null;
  country: string;
  kycTier: string;
  role: string;
  roles?: string[];
  isSuspended: boolean;
  suspensionReason?: string | null;
  createdAt: string;
  location?: string | null;
}

function mapBackendUser(u: BackendUser): User {
  const identityStatus = u.kycTier !== "TIER_0_BASIC" ? "verified" : "not_started";
  const status = u.isSuspended ? "suspended" : identityStatus === "verified" ? "verified" : "active";
  const maskedPhone = u.phoneNumber ? `•••${u.phoneNumber.slice(-4)}` : u.email ?? "—";
  return {
    id: u.id,
    name: u.fullName,
    email: u.email ?? "",
    avatarUrl: u.avatarUrl ?? undefined,
    contact: maskedPhone,
    status,
    accountStatus: u.isSuspended ? "suspended" : "active",
    identityStatus,
    suspensionReason: u.suspensionReason ?? null,
    location: u.location ?? null,
    market: u.country,
    joinedAt: u.createdAt,
    openRequests: 0,
    professionalProfileId: null,
    roles: mapBackendRoles(u.role, u.roles),
  };
}

export async function listUsers(params: ListUsersParams = {}): Promise<Paginated<User>> {
  if (USE_MOCKS) {
    const items = db.users.filter(
      (u) =>
        inList(params.status, u.status) &&
        inList(params.identityStatus, u.identityStatus) &&
        inList(params.location, u.location ?? "") &&
        matches(params.search, u.name, u.id, u.location),
    );
    return delay(paginate(items, params));
  }

  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const res = await http<{ page: number; limit: number; total: number; users: BackendUser[] }>(endpoints.users, {
    query: { page, limit: pageSize, search: params.search },
  });
  let items = res.users.map(mapBackendUser);
  if (params.status?.length) items = items.filter((u) => inList(params.status, u.status));
  if (params.identityStatus?.length) items = items.filter((u) => inList(params.identityStatus, u.identityStatus));
  return { items, total: res.total, page: res.page, pageSize: res.limit };
}

export async function getUser(id: string): Promise<User> {
  if (USE_MOCKS) {
    const user = db.users.find((u) => u.id === id);
    return user ? delay(user) : notFound("User");
  }
  const res = await http<{
    profile: BackendUser;
    addresses: Array<{ city?: string | null; state?: string | null }>;
    verifications: Array<{
      id: string;
      country: string;
      idType: string;
      outcome: string;
      failureReason?: string | null;
      createdAt: string;
    }>;
    sessions?: Array<{
      id: string;
      deviceFingerprint: string | null;
      ipAddress: string | null;
      userAgent: string | null;
      isRevoked: boolean;
      lastActiveAt: string;
    }>;
    bankVerifications?: Array<{
      id: string;
      country: string;
      method: string;
      bankCode?: string | null;
      accountNumberMasked: string;
      accountName: string;
      verifiedIdName: string;
      similarityScore: string;
      isApproved: boolean;
      createdAt: string;
    }>;
  }>(endpoints.user(id));
  const mapped = mapBackendUser(res.profile);
  const firstAddr = res.addresses?.[0];
  if (firstAddr) {
    const parts = [firstAddr.city, firstAddr.state].filter(Boolean) as string[];
    const unique = parts.filter((v, idx) => parts.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx);
    mapped.location = unique.join(", ") || null;
  }
  const latestOutcome = res.verifications?.[0]?.outcome;
  if (mapped.identityStatus !== "verified" && latestOutcome) {
    mapped.identityStatus =
      latestOutcome === "PASSED"
        ? "verified"
        : latestOutcome === "FAILED"
          ? "failed"
          : "pending";
  }
  mapped.verifications = (res.verifications ?? []).map((v) => ({
    id: v.id,
    country: v.country,
    idType: v.idType,
    outcome: v.outcome,
    failureReason: v.failureReason ?? null,
    createdAt: v.createdAt,
  }));
  mapped.sessions = res.sessions ?? [];
  mapped.bankVerifications = (res.bankVerifications ?? []).map((b) => ({
    id: b.id,
    country: b.country,
    method: b.method,
    bankCode: b.bankCode ?? null,
    accountNumberMasked: b.accountNumberMasked,
    accountName: b.accountName,
    verifiedIdName: b.verifiedIdName,
    similarityScore: b.similarityScore,
    isApproved: b.isApproved,
    createdAt: b.createdAt,
  }));
  return mapped;
}

export function createUser(input: CreateUserInput): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("users.manage");
    if (denied) return denied;
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail("An account with this email already exists. Review the email address and try again.", 409, "email_taken");
    }
    const user: User = {
      id: nextId("USR", db.users.map((u) => u.id)),
      name: input.name.trim(),
      email,
      contact: `•••${input.phone.replace(/\D/g, "").slice(-4)}`,
      status: "pending",
      accountStatus: "active",
      identityStatus: "pending",
      suspensionReason: null,
      location: null,
      market: "Nigeria",
      joinedAt: nowIso(),
      openRequests: 0,
      professionalProfileId: null,
    };
    db.users.unshift(user);
    recordAudit({ event: "User created", category: "account_access", target: { id: user.id, label: user.name }, changes: [{ label: "Account type", value: "Customer" }], reason: null });
    return delay(user);
  }
  return Promise.reject(
    new ApiError("Admin user creation is not enabled on the backend; users register via the mobile app.", 501),
  );
}

export async function suspendUser(id: string, reason: string): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("accounts.suspend") ?? requireReason(reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    user.accountStatus = "suspended";
    user.status = "suspended";
    user.suspensionReason = reason.trim();
    recordAudit({
      event: "Account suspended",
      category: "account_access",
      target: { id: user.id, label: user.name },
      changes: [
        { label: "Account status · before", value: "Active" },
        { label: "Account status · after", value: "Suspended" },
      ],
      reason: reason.trim(),
    });
    return delay(user);
  }
  await http(endpoints.suspendUser(id), { method: "POST", body: { reason } });
  return getUser(id);
}

export async function restoreUser(id: string, reason: string): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("accounts.suspend") ?? requireReason(reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    user.accountStatus = "active";
    user.suspensionReason = null;
    user.status = user.identityStatus === "verified" ? "verified" : user.identityStatus === "pending" ? "pending" : "active";
    recordAudit({
      event: "Account restored",
      category: "account_access",
      target: { id: user.id, label: user.name },
      changes: [
        { label: "Account status · before", value: "Suspended" },
        { label: "Account status · after", value: "Active" },
      ],
      reason: reason.trim(),
    });
    return delay(user);
  }
  await http(endpoints.restoreUser(id), { method: "POST", body: {} });
  return getUser(id);
}

export function deleteUser(id: string, input: DeleteUserInput): Promise<void> {
  if (USE_MOCKS) {
    const denied = forbidden("users.manage") ?? requireReason(input.reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    if (input.confirmId.trim() !== user.id) return fail("The account ID does not match.", 422, "confirm_mismatch");
    if (user.openRequests > 0) {
      return fail("This account has an open request. Resolve outstanding obligations before deleting it.", 409, "deletion_blocked");
    }
    db.users.splice(db.users.indexOf(user), 1);
    recordAudit({ event: "User deleted", category: "account_access", target: { id: user.id, label: user.name }, changes: [], reason: input.reason.trim() });
    return delay(undefined);
  }
  return Promise.reject(
    new ApiError("Hard-deleting accounts is disabled for financial audit compliance; suspend the account instead.", 501),
  );
}

/** SUPER_ADMIN: assign one or more staff roles to any user (empty array reverts to regular USER). */
export async function assignUserRoles(id: string, staffRoles: AdminRole[]): Promise<User> {
  if (USE_MOCKS) {
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    user.roles = staffRoles;
    return delay(user);
  }
  const backendRoles = staffRoles.length > 0 ? staffRoles.map(toBackendRole) : ["USER"];
  await http(endpoints.userRole(id), { method: "PATCH", body: { roles: backendRoles } });
  return getUser(id);
}
